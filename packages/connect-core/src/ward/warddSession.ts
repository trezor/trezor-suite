import type { WardProvider } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import type { WarddSession } from '@trezor/connect-common/src/types/api/ward/warddSession';
import { MessagesSchema as Messages } from '@trezor/protobuf';
import { Validate } from '@trezor/schema-utils';
import { ScheduleActionTimeoutError, scheduleAction } from '@trezor/utils';

import { type RelayedCall, openWardStore } from './openWardStore';
import { createRelayDevice } from './relayDevice';
import { WarddClient, WarddError, stripAbsent } from './warddClient';
import type { DeviceCommands } from '../device/DeviceCommands';

type DeviceCommandsType = ReturnType<typeof DeviceCommands>;

/** How long connecting to wardd, its handshake, opening the store and the sync may take together. */
export const WARDD_SESSION_SYNC_TIMEOUT = 10_000;
/** How long one pull may wait for wardd before the device is told there is nothing. */
export const WARDD_SESSION_PULL_TIMEOUT = 5_000;

/**
 * The answer to a pull nobody can serve. `WardEntryAck` has no "unavailable" field, and a `Cancel`
 * would end the device's whole workflow. Against a real root the device refuses this ack as an
 * absence without a witness and its label lookup falls back; against an empty tree it is a valid
 * absence. Either way the device shows nothing wardd did not prove.
 */
export const UNSERVED_ENTRY_ACK: Messages.WardEntryAck = { proof: [] };

type DeviceGate = {
    track: <T>(deviceCall: () => Promise<T>) => Promise<T>;
    /** Refuses every later device call; resolves once those already running have ended. */
    close: () => Promise<unknown>;
};

/**
 * A timed-out sync leaves wardd's conversation running in the background. The gate keeps it from
 * starting device calls after the method has moved on, and lets the method wait out a call that
 * has already started, so its own call does not meet another on the session.
 */
const createDeviceGate = (): DeviceGate => {
    let isOpen = true;
    const running = new Set<Promise<unknown>>();

    return {
        track: deviceCall => {
            if (!isOpen) {
                return Promise.reject(
                    ERRORS.TypedError('Runtime', 'the wardd session was abandoned'),
                );
            }
            const promise = deviceCall();
            const forget = () => running.delete(promise);
            running.add(promise);
            promise.then(forget, forget);

            return promise;
        },
        close: () => {
            isOpen = false;

            return Promise.allSettled(running);
        },
    };
};

const toConnectError = (error: unknown) => {
    if (error instanceof WarddError) return ERRORS.TypedError('Runtime', `wardd ${error.message}`);
    if (error instanceof ScheduleActionTimeoutError) {
        return ERRORS.TypedError(
            'Runtime',
            `wardd timeout: no sync within ${WARDD_SESSION_SYNC_TIMEOUT} ms`,
        );
    }

    return error;
};

export type WarddSessionContext = {
    /** A further call on the synced wardd connection; absent when the method goes on without. */
    relayed?: RelayedCall;
};

type WithWarddSessionOptions = {
    wardd?: WarddSession;
    /** Go on without wardd when it is unreachable, refuses or is late, instead of failing. */
    failOpen: boolean;
    /** Narrows what wardd may put on the device while it syncs the session. */
    syncAllow?: readonly Messages.MessageKey[];
};

/**
 * wardd for the length of one method call. With `wardd` given, it syncs this device session
 * through wardd within WARDD_SESSION_SYNC_TIMEOUT (connect, handshake, open the store, sync), then
 * runs `fn`. The pulls of `fn`'s device calls are answered from the same connection, each within
 * WARDD_SESSION_PULL_TIMEOUT, and never with `Cancel`: a pull that cannot be served gets
 * `UNSERVED_ENTRY_ACK`, also when there is no wardd at all.
 *
 * The session must be synced in the same call: on a WM build the device reads WARD online only in
 * a session it synced, and Connect gives no guarantee that the next call gets the same session.
 */
export const withWarddSession = async <T>(
    cmd: DeviceCommandsType,
    { wardd, failOpen, syncAllow }: WithWarddSessionOptions,
    fn: (context: WarddSessionContext) => Promise<T>,
): Promise<T> => {
    const gate = createDeviceGate();
    // One call on `client`, the device lent to it for the messages that call may send (and that
    // `allowed` lists, when given), each device call through the gate.
    const relayedOn =
        (client: WarddClient, allowed?: readonly Messages.MessageKey[]): RelayedCall =>
        (method, params) => {
            const device = createRelayDevice(cmd, { method, params }, allowed);

            return client.call(method, params, message => gate.track(() => device(message)));
        };

    let client: WarddClient | undefined;
    if (wardd) {
        // Kept outside the action, so a timeout can close a connection the action still holds.
        const started: { client?: WarddClient } = {};
        try {
            client = await scheduleAction(
                async signal => {
                    started.client = await WarddClient.connect({
                        socket: wardd.socket,
                        token: wardd.token,
                        signal,
                    });
                    const relayed = relayedOn(started.client);
                    await openWardStore({
                        cmd,
                        wallet: wardd,
                        relayed,
                        trackDeviceCall: gate.track,
                    });
                    await relayedOn(started.client, syncAllow)('sync', { rejoin: false });

                    return started.client;
                },
                { timeout: WARDD_SESSION_SYNC_TIMEOUT },
            );
        } catch (error) {
            const settled = gate.close();
            started.client?.close();
            await settled;
            if (!failOpen) throw toConnectError(error);
        }
    }

    const session = client;
    const provider: WardProvider = {
        serveEntry: async request => {
            if (!session) return UNSERVED_ENTRY_ACK;
            try {
                const served = await scheduleAction(
                    () => session.call('serveEntry', { request: stripAbsent(request), staged: [] }),
                    { timeout: WARDD_SESSION_PULL_TIMEOUT },
                );
                const ack = { ...UNSERVED_ENTRY_ACK, ...stripAbsent(served) };

                // An ack the session would refuse to send leaves the device waiting mid-call.
                return Validate(Messages.MessageType.properties.WardEntryAck, ack)
                    ? ack
                    : UNSERVED_ENTRY_ACK;
            } catch {
                return UNSERVED_ENTRY_ACK;
            }
        },
    };

    try {
        return await cmd.withWardProvider(provider, () =>
            fn({ relayed: session && relayedOn(session) }),
        );
    } catch (error) {
        throw toConnectError(error);
    } finally {
        session?.close();
    }
};
