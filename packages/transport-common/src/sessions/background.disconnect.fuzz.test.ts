import fc from 'fast-check';

import { DEVICE_NOT_FOUND, UNEXPECTED_ERROR } from '../errors';
import { type Descriptor, PathInternal, type PathPublic, type Session } from '../types';
import { SessionsBackground } from './background';
import { SessionsClient } from './client';

// Fuzzes the sessions lock protocol while the device is unplugged and replugged.
//
// background.fuzz.test.ts fuzzes the arrival order of acquire, steal and release, but keeps the
// device connected. Here plug and unplug events arrive between the client messages too: a *Done can
// come after its device is gone, a request can wait for the lock while its device is unplugged, and
// a replugged device gets a new public path while requests with the old one are still in flight.
// Internal paths are raw USB serials, so the serials include Object.prototype keys.
//
// Messages are sent without awaiting them and microtasks are flushed in between. The 4s lock timeout
// never fires, so a leaked lock shows up as a client that never finishes.
//
// Invariants checked after every run:
//   INV-A: a device has at most one committed owner. A disconnect supersedes every owner, a steal
//          only the owner whose session was claimed as `previous`.
//   INV-B: every client finishes and the lock queue ends up empty.
//   INV-C: the background never throws. JestCustomEnv rethrows its console.error, so a throw comes
//          back as a rejected handleMessage and not as UNEXPECTED_ERROR. Both are counted.
//   INV-D: a device with any serial gets registered, and Object.prototype stays untouched.

// Enough microtask turns to let any unblocked handleMessage chain settle.
const flushMicrotasks = async () => {
    for (let i = 0; i < 16; i += 1) {
        await Promise.resolve();
    }
};

// A hostile or broken device can report a serial that collides with an Object.prototype key.
const INTERNAL_PATHS = ['dev-1', 'toString', '__proto__', 'hasOwnProperty'] as const;

const committedSession = (
    descriptors: Descriptor[],
    publicPath: PathPublic | null,
): Session | null =>
    publicPath === null ? null : (descriptors.find(d => d.path === publicPath)?.session ?? null);

const isUnexpected = (res: { success: boolean; error?: { code?: string } }) =>
    !res.success && res.error?.code === UNEXPECTED_ERROR;

type Phase = 'idle' | 'acquired' | 'committed' | 'releasing' | 'done';

interface Actor {
    index: number;
    client: SessionsClient;
    steals: boolean;
    phase: Phase;
    // A request is in flight. A real client awaits the reply before the next request.
    busy: boolean;
    // The public path that acquireIntent was sent with, it may go stale.
    targetPath: PathPublic | null;
    granted: Session | null;
    internalPath: PathInternal | null;
}

interface RunState {
    // Owners that committed and were not superseded, see INV-A.
    owners: { client: number; session: Session }[];
    maxOwners: number;
    observedCurrent: Session | null;
    // Sessions that some client claimed as `previous`. Only for these does a releaseRequest
    // supersede the owner, as in background.fuzz.test.ts.
    claimedPreviouses: Session[];
    connected: boolean;
    currentPublicPath: PathPublic | null;
    // Survives a disconnect, for requests with a stale path.
    lastPublicPath: PathPublic | null;
    generation: number;
    adminBusy: boolean;
    unexpectedErrors: number;
    registrationFailures: number;
}

// Counted across all runs, to prove that the fuzzer reaches the disconnect windows.
interface Sentinels {
    reconnects: number;
    acquireIntentOnMissingDevice: number;
    acquireDoneAfterDisconnect: number;
    releaseDoneAfterDisconnect: number;
}

interface RunResult {
    maxOwners: number;
    allReachedDone: boolean;
    locksQueueLength: number;
    unexpectedErrors: number;
    registrationFailures: number;
    probeSettled: boolean;
}

const runDisconnectChurn = async (
    script: number[],
    clientCount: number,
    steals: boolean[],
    pathPool: string[],
    sentinels: Sentinels,
): Promise<RunResult> => {
    const background = new SessionsBackground();
    const admin = new SessionsClient(background);
    await admin.handshake();

    const state: RunState = {
        owners: [],
        maxOwners: 0,
        observedCurrent: null,
        claimedPreviouses: [],
        connected: false,
        currentPublicPath: null,
        lastPublicPath: null,
        generation: 0,
        adminBusy: false,
        unexpectedErrors: 0,
        registrationFailures: 0,
    };

    const connectDevice = (res: Awaited<ReturnType<SessionsClient['enumerateDone']>>) => {
        if (isUnexpected(res)) state.unexpectedErrors += 1;
        if (!res.success || res.payload.descriptors.length !== 1) {
            // With plain-object dictionaries, a serial like 'toString' is not registered.
            state.registrationFailures += 1;

            return;
        }
        state.connected = true;
        state.currentPublicPath = res.payload.descriptors[0]?.path ?? null;
        state.lastPublicPath = state.currentPublicPath ?? state.lastPublicPath;
        state.observedCurrent = committedSession(res.payload.descriptors, state.currentPublicPath);
    };

    // The initial connect is generation 0.
    connectDevice(
        await admin.enumerateDone({
            descriptors: [{ path: PathInternal(pathPool[0] as string), type: 1, apiType: 'usb' }],
        }),
    );
    state.generation = 1;

    const fireDisconnect = () => {
        if (state.adminBusy || !state.connected) return;
        state.adminBusy = true;
        admin.enumerateDone({ descriptors: [] }).then(
            res => {
                state.adminBusy = false;
                if (isUnexpected(res)) state.unexpectedErrors += 1;
                // The background deleted the descriptor, so the disconnect superseded every owner.
                state.owners = [];
                state.observedCurrent = null;
                state.connected = false;
                state.currentPublicPath = null;
            },
            () => {
                state.unexpectedErrors += 1;
                state.adminBusy = false;
            },
        );
    };

    const fireReconnect = () => {
        if (state.adminBusy || state.connected) return;
        state.adminBusy = true;
        sentinels.reconnects += 1;
        const internal = pathPool[state.generation % pathPool.length] as string;
        state.generation += 1;
        admin
            .enumerateDone({
                descriptors: [{ path: PathInternal(internal), type: 1, apiType: 'usb' }],
            })
            .then(
                res => {
                    state.adminBusy = false;
                    connectDevice(res);
                },
                () => {
                    state.unexpectedErrors += 1;
                    state.adminBusy = false;
                },
            );
    };

    background.on('releaseRequest', descriptor => {
        const superseded = descriptor.session;
        if (superseded === null || !state.claimedPreviouses.includes(superseded)) return;
        const notified = state.owners.findIndex(o => o.session === superseded);
        if (notified >= 0) state.owners.splice(notified, 1);
    });

    try {
        const actors: Actor[] = Array.from({ length: clientCount }, (_, i) => ({
            index: i,
            client: new SessionsClient(background),
            steals: steals[i] ?? false,
            phase: 'idle',
            busy: false,
            targetPath: null,
            granted: null,
            internalPath: null,
        }));

        const advance = (actor: Actor) => {
            if (actor.busy || actor.phase === 'done') return;

            if (actor.phase === 'idle') {
                // While disconnected, use the last known public path, like a real client with
                // outdated descriptors.
                const target = state.currentPublicPath ?? state.lastPublicPath;
                if (!target) {
                    actor.phase = 'done';

                    return;
                }
                const previous = actor.steals ? state.observedCurrent : null;
                if (previous !== null) state.claimedPreviouses.push(previous);
                actor.targetPath = target;
                actor.busy = true;
                actor.client.acquireIntent({ path: target, previous }).then(
                    res => {
                        actor.busy = false;
                        if (isUnexpected(res)) state.unexpectedErrors += 1;
                        if (res.success) {
                            actor.granted = res.payload.session;
                            actor.phase = 'acquired';
                        } else {
                            if (!res.success && res.error.code === DEVICE_NOT_FOUND) {
                                sentinels.acquireIntentOnMissingDevice += 1;
                            }
                            actor.phase = 'done';
                        }
                    },
                    () => {
                        // The background threw, see INV-C.
                        state.unexpectedErrors += 1;
                        actor.busy = false;
                        actor.phase = 'done';
                    },
                );
            } else if (actor.phase === 'acquired') {
                actor.busy = true;
                actor.client.acquireDone({ path: actor.targetPath as PathPublic }).then(
                    res => {
                        actor.busy = false;
                        if (isUnexpected(res)) state.unexpectedErrors += 1;
                        if (res.success && actor.granted) {
                            state.owners.push({ client: actor.index, session: actor.granted });
                            state.maxOwners = Math.max(state.maxOwners, state.owners.length);
                            state.observedCurrent = committedSession(
                                res.payload.descriptors,
                                state.currentPublicPath,
                            );
                            actor.phase = 'committed';
                        } else {
                            // The device disconnected between acquireIntent and acquireDone.
                            if (!res.success && res.error.code === DEVICE_NOT_FOUND) {
                                sentinels.acquireDoneAfterDisconnect += 1;
                            }
                            actor.phase = 'done';
                        }
                    },
                    () => {
                        state.unexpectedErrors += 1;
                        actor.busy = false;
                        actor.phase = 'done';
                    },
                );
            } else if (actor.phase === 'committed') {
                actor.busy = true;
                actor.client.releaseIntent({ session: actor.granted as Session }).then(
                    res => {
                        actor.busy = false;
                        if (isUnexpected(res)) state.unexpectedErrors += 1;
                        if (res.success) {
                            actor.internalPath = res.payload.path;
                            actor.phase = 'releasing';
                        } else {
                            actor.phase = 'done';
                        }
                    },
                    () => {
                        state.unexpectedErrors += 1;
                        actor.busy = false;
                        actor.phase = 'done';
                    },
                );
            } else if (actor.phase === 'releasing') {
                actor.busy = true;
                actor.client.releaseDone({ path: actor.internalPath as PathInternal }).then(
                    res => {
                        actor.busy = false;
                        if (isUnexpected(res)) state.unexpectedErrors += 1;
                        const owned = state.owners.findIndex(o => o.client === actor.index);
                        if (owned >= 0) state.owners.splice(owned, 1);
                        if (res.success) {
                            state.observedCurrent = committedSession(
                                res.payload.descriptors,
                                state.currentPublicPath,
                            );
                            // The device disconnected between releaseIntent and releaseDone. A
                            // reconnected one has a new public path.
                            if (!res.payload.descriptors.some(d => d.path === actor.targetPath)) {
                                sentinels.releaseDoneAfterDisconnect += 1;
                            }
                        }
                        actor.phase = 'done';
                    },
                    () => {
                        state.unexpectedErrors += 1;
                        actor.busy = false;
                        actor.phase = 'done';
                    },
                );
            }
        };

        // Phase 1 replays the fuzzed order of client messages and plug events. The slot after the
        // last client disconnects the device, the next one reconnects it.
        for (const pick of script) {
            const slot = pick % (clientCount + 2);
            if (slot === clientCount) {
                fireDisconnect();
            } else if (slot === clientCount + 1) {
                fireReconnect();
            } else {
                const actor = actors[slot];
                if (actor) advance(actor);
            }

            await flushMicrotasks();
        }

        // Phase 2 lets every client finish without further plug events. A round in which no client
        // changes its phase means that one is stuck behind a leaked lock.
        for (let round = 0; round < clientCount * 20; round += 1) {
            if (actors.every(a => a.phase === 'done')) break;
            const before = actors.map(a => a.phase).join('|');
            actors.forEach(a => advance(a));

            await flushMicrotasks();
            if (actors.map(a => a.phase).join('|') === before) break;
        }

        // Finally the device, reconnected if needed, must be acquirable without waiting for the 4s
        // timeout of a leaked lock.
        if (!state.connected) {
            fireReconnect();
            await flushMicrotasks();
        }
        let probeSettled = false;
        let probeSuccess = false;
        const probePath = state.currentPublicPath;
        if (probePath) {
            const sessionsRes = await admin.getSessions();
            const current = sessionsRes.success
                ? committedSession(sessionsRes.payload.descriptors, probePath)
                : null;
            admin.acquireIntent({ path: probePath, previous: current }).then(
                res => {
                    probeSettled = true;
                    probeSuccess = res.success;
                },
                () => {
                    state.unexpectedErrors += 1;
                    probeSettled = true;
                },
            );
            await flushMicrotasks();
            if (probeSuccess) {
                // Free the lock that this acquireIntent took.
                await admin.acquireDone({ path: probePath, abort: true });
                await flushMicrotasks();
            }
        }

        return {
            maxOwners: state.maxOwners,
            allReachedDone: actors.every(a => a.phase === 'done'),
            locksQueueLength: (background as unknown as { locksQueue: unknown[] }).locksQueue
                .length,
            unexpectedErrors: state.unexpectedErrors,
            registrationFailures: state.registrationFailures,
            probeSettled,
        };
    } finally {
        background.dispose();
    }
};

const churn = (maxClients: number) =>
    fc.integer({ min: 2, max: maxClients }).chain(clientCount =>
        fc.record({
            clientCount: fc.constant(clientCount),
            steals: fc.array(fc.boolean(), { minLength: clientCount, maxLength: clientCount }),
            // Reconnects cycle through the pool, so with one serial the same device comes back.
            pathPool: fc.array(fc.constantFrom(...INTERNAL_PATHS), {
                minLength: 1,
                maxLength: 3,
            }),
            script: fc.array(fc.integer({ min: 0, max: clientCount + 1 }), {
                minLength: 2,
                maxLength: 25,
            }),
        }),
    );

describe('sessions fuzz (disconnect/reconnect churn)', () => {
    it('INV A-D: safety, no leaked lock, no crash, no pollution under unplug churn', async () => {
        const sentinels: Sentinels = {
            reconnects: 0,
            acquireIntentOnMissingDevice: 0,
            acquireDoneAfterDisconnect: 0,
            releaseDoneAfterDisconnect: 0,
        };

        await fc.assert(
            fc.asyncProperty(churn(4), async ({ clientCount, steals, pathPool, script }) => {
                const result = await runDisconnectChurn(
                    script,
                    clientCount,
                    steals,
                    pathPool,
                    sentinels,
                );

                // INV-C
                expect(result.unexpectedErrors).toBe(0);
                // INV-D
                expect(result.registrationFailures).toBe(0);
                // INV-A
                expect(result.maxOwners).toBeLessThanOrEqual(1);
                // INV-B
                expect(result.allReachedDone).toBe(true);
                expect(result.probeSettled).toBe(true);
                expect(result.locksQueueLength).toBe(0);

                // INV-D
                const probe: Record<string, unknown> = {};
                expect(probe.session).toBeUndefined();
                expect(probe.sessionOwner).toBeUndefined();
                expect(probe['dev-1']).toBeUndefined();
                expect(Object.keys(Object.prototype)).toHaveLength(0);
            }),
            { numRuns: 5000 },
        );

        // Each window is hit in far more than one run in a thousand, so these cannot flake.
        expect(sentinels.reconnects).toBeGreaterThan(0);
        expect(sentinels.acquireIntentOnMissingDevice).toBeGreaterThan(0);
        expect(sentinels.acquireDoneAfterDisconnect).toBeGreaterThan(0);
        expect(sentinels.releaseDoneAfterDisconnect).toBeGreaterThan(0);
    }, 30000);
});
