import { WARD_STORAGE_INCREMENT } from '@trezor/ward-core';

import { RelayLink, type RelayLinkOptions } from './replication';

const GRACE = 20;
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const relayLink = (overrides: Partial<RelayLinkOptions> = {}) => {
    const state = {
        limit: 100_000 as number | null,
        starts: 0,
        resyncs: 0,
        stored: 1_000,
        skew: 0,
    };
    const link = new RelayLink({
        ownerId: 'owner',
        hasRelay: true,
        askLimit: () => Promise.resolve(state.limit),
        start: () => {
            state.starts += 1;
        },
        resync: () => {
            state.resyncs += 1;
        },
        storedBytes: () => state.stored,
        graceMs: GRACE,
        settleMs: GRACE,
        now: () => Date.now() + state.skew,
        ...overrides,
    });

    return { link, state };
};

const synchronized = async (link: RelayLink) => {
    await link.status(); // Starts it, as the owner is funded.
    link.opened();
    link.answered();
    await wait(GRACE * 2);
};

describe('RelayLink', () => {
    it('reports a store without a relay as local', async () => {
        const { link } = relayLink({ hasRelay: false });
        link.stored('a');
        expect(await link.status()).toMatchObject({
            state: 'local',
            reason: 'no_relay',
            waiting: 0,
        });
    });

    it('connects an unfunded owner only once the Quota Manager funds it', async () => {
        const { link, state } = relayLink();
        state.limit = null;
        link.begin();
        await wait(1);
        expect(state.starts).toBe(0);
        expect(await link.status()).toMatchObject({ reason: 'no_registration' });
        expect(state.starts).toBe(0);
        state.limit = 65_536;
        await link.status();
        expect(state.starts).toBe(1);
        await link.status();
        expect(state.starts).toBe(1);
        link.close();
    });

    it('connects at once without a Quota Manager, or when it cannot be asked', async () => {
        const without = relayLink({ askLimit: undefined });
        without.link.begin();
        expect(without.state.starts).toBe(1);
        const down = relayLink({ askLimit: () => Promise.reject(new Error('down')) });
        down.link.begin();
        await wait(GRACE * 2);
        expect(down.state.starts).toBe(1);
        down.link.close();
    });

    it('replicates once connected and answered', async () => {
        const { link } = relayLink();
        link.stored('a');
        expect(await link.status()).toMatchObject({
            state: 'not_replicating',
            reason: 'relay_unreachable',
            waiting: 1,
        });
        await synchronized(link);
        expect(await link.status()).toMatchObject({
            state: 'replicating',
            waiting: 0,
            needBytes: 0,
        });
    });

    it('names a missing registration and asks for a first allocation', async () => {
        const { link, state } = relayLink();
        state.limit = null;
        link.stored('a');
        expect(await link.status()).toMatchObject({
            state: 'not_replicating',
            reason: 'no_registration',
            limitBytes: null,
            waiting: 1,
            needBytes: WARD_STORAGE_INCREMENT,
        });
    });

    it('counts the writes a refusal concerns, and those after it', async () => {
        const { link, state } = relayLink();
        await link.status(); // Caches the limit the relay will refuse under.
        await synchronized(link);
        link.stored('before'); // Long enough ago to have been accepted.
        await wait(GRACE * 2);
        link.stored('refused');
        state.limit = 1_000;
        link.refusedForQuota();
        link.refusedForQuota(); // Evolu may report one refusal twice.
        link.stored('after');
        const status = await link.status();
        expect(status).toMatchObject({
            state: 'not_replicating',
            reason: 'quota_full',
            waiting: 2,
        });
        expect(status.needBytes).toBeGreaterThan(0);
    });

    it('resynchronizes once the owner has more storage, and then nothing waits', async () => {
        const { link, state } = relayLink();
        await synchronized(link);
        state.limit = 1_000;
        link.stored('refused');
        link.refusedForQuota();
        await wait(1); // The refusal's own look at the limit.
        expect(await link.status()).toMatchObject({ reason: 'quota_full' });
        expect(state.resyncs).toBe(0);

        state.limit = 70_000;
        expect(await link.status()).toMatchObject({ state: 'replicating', waiting: 1 });
        expect(state.resyncs).toBe(1);
        link.answered();
        await wait(GRACE * 2);
        expect(await link.status()).toMatchObject({ state: 'replicating', waiting: 0 });
    });

    it('resynchronizes after storage given while the refusal still asked for the limit', async () => {
        // The refusal's own look at the limit answers only after the allocation, so that answer
        // must not pass for the limit the relay refused under.
        let hold = false;
        let answer: ((limit: number | null) => void) | undefined;
        const { link, state } = relayLink({
            askLimit: () =>
                hold
                    ? new Promise<number | null>(resolve => {
                          answer = resolve;
                      })
                    : Promise.resolve(state.limit),
        });
        state.limit = 1_000;
        await synchronized(link); // The cache holds the limit the relay refuses under.
        link.stored('refused');
        hold = true;
        link.refusedForQuota(); // Its fresh look at the limit now waits for an answer.
        hold = false;
        state.limit = 70_000; // Another host of the wallet gives storage.
        answer!(state.limit);
        await wait(1);
        expect(await link.status()).toMatchObject({ state: 'replicating', waiting: 1 });
        expect(state.resyncs).toBe(1);
        link.answered();
        await wait(GRACE * 2);
        expect(await link.status()).toMatchObject({ state: 'replicating', waiting: 0 });
    });

    it('resynchronizes once storage grows when the limit refused under was never known', async () => {
        // The Quota Manager could not be asked when the relay refused, nor by the refusal itself.
        let isDown = true;
        const { link, state } = relayLink({
            askLimit: () =>
                isDown ? Promise.reject(new Error('down')) : Promise.resolve(state.limit),
        });
        await synchronized(link);
        link.stored('refused');
        link.refusedForQuota();
        await wait(1);
        expect(await link.status()).toMatchObject({ reason: 'quota_full' });

        isDown = false;
        state.limit = 70_000;

        expect(await link.status()).toMatchObject({ state: 'replicating', needBytes: 0 });
        expect(state.resyncs).toBe(1);
    });

    it('resynchronizes when the refusal looked at the limit only after storage was given', async () => {
        // Nothing cached, and the refusal's own look answers after an allocation.
        let mode: 'down' | 'held' | 'up' = 'down';
        let answer: ((limit: number | null) => void) | undefined;
        const { link, state } = relayLink({
            askLimit: () => {
                if (mode === 'down') return Promise.reject(new Error('down'));
                if (mode === 'held') {
                    return new Promise<number | null>(resolve => {
                        answer = resolve;
                    });
                }

                return Promise.resolve(state.limit);
            },
        });
        await synchronized(link);
        link.stored('refused');
        mode = 'held';
        link.refusedForQuota();
        state.limit = 70_000;
        answer!(state.limit);
        await wait(1);
        mode = 'up';

        expect(await link.status()).toMatchObject({ state: 'replicating' });
        expect(state.resyncs).toBe(1);
    });

    it('ignores a refusal from before the last resync, which storage since then answers', async () => {
        const { link, state } = relayLink();
        await synchronized(link);
        state.limit = 1_000;
        link.stored('refused');
        const refusedAt = Date.now();
        link.refusedForQuota(refusedAt);
        await wait(1);
        state.limit = 70_000;
        await wait(2);
        expect(await link.status()).toMatchObject({ state: 'replicating' });
        expect(state.resyncs).toBe(1);

        // The same refusal, reported again only now, after the resync.
        link.refusedForQuota(refusedAt);

        expect(await link.status()).toMatchObject({ state: 'replicating', needBytes: 0 });
        expect(state.resyncs).toBe(1);
    });

    it('keeps records waiting when the resync is refused again', async () => {
        const { link, state } = relayLink();
        await synchronized(link);
        state.limit = 1_000;
        link.stored('refused');
        link.refusedForQuota();
        await wait(1);
        state.limit = 2_000;
        await link.status();
        await wait(GRACE * 2);
        link.refusedForQuota();
        link.answered();
        await wait(GRACE * 2);
        expect(await link.status()).toMatchObject({ reason: 'quota_full', waiting: 1 });
        expect(state.resyncs).toBe(1);
    });

    it('resyncs once more after a refusal that may answer a write from before the resync', async () => {
        const { link, state } = relayLink();
        await synchronized(link);
        state.limit = 1_000;
        link.stored('refused');
        link.refusedForQuota();
        await wait(1);
        state.limit = 70_000;
        // Refused while the resync waits for the relay: possibly a write sent under the old limit.
        const resyncing = link.status();
        await wait(1);
        link.refusedForQuota();
        await resyncing;
        expect(state.resyncs).toBe(1);

        // So the larger limit gets one more resync.
        const again = link.status();
        await wait(1);
        expect(state.resyncs).toBe(2);
        // Refused right after that one too: the relay really is full, and no third resync follows.
        link.refusedForQuota();
        await again;
        expect(await link.status()).toMatchObject({ reason: 'quota_full' });
        expect(state.resyncs).toBe(2);
    });

    it('does not resync on a limit the Quota Manager could not report', async () => {
        const { link, state } = relayLink({ askLimit: () => Promise.reject(new Error('down')) });
        await synchronized(link);
        link.stored('refused');
        link.refusedForQuota();
        await wait(1);
        expect(await link.status()).toMatchObject({ reason: 'quota_full', waiting: 1 });
        expect(state.resyncs).toBe(0);
    });

    it('reports a lost connection, and the writes made while it was down', async () => {
        const { link } = relayLink();
        await synchronized(link);
        link.disconnected();
        link.stored('a');
        expect(await link.status()).toMatchObject({ reason: 'relay_unreachable', waiting: 1 });
        await synchronized(link);
        expect(await link.status()).toMatchObject({ state: 'replicating', waiting: 0 });
    });

    it('asks for more storage before the relay refuses', async () => {
        const { link, state } = relayLink();
        await synchronized(link);
        state.limit = 64 * 1024;
        state.stored = 60 * 1024;
        state.skew = 10_000; // Past the cached limit.
        expect(await link.status()).toMatchObject({
            state: 'replicating',
            needBytes: WARD_STORAGE_INCREMENT,
        });
    });
});
