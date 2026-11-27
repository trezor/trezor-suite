import { ERRORS } from '@trezor/connect-common/src/constants';
import type { WarddSession } from '@trezor/connect-common/src/types/api/ward/warddSession';
import { MessagesSchema as Messages } from '@trezor/protobuf';
import { Validate } from '@trezor/schema-utils';
import { ScheduleActionTimeoutError, scheduleAction } from '@trezor/utils';

import { openWardStore } from './openWardStore';
import { createRelayDevice } from './relayAllowlist';
import { type OnDeviceCall, WarddClient, WarddError, stripAbsent } from './warddClient';
import type { DeviceCommands } from '../device/DeviceCommands';

type DeviceCommandsType = ReturnType<typeof DeviceCommands>;

/** How long connecting to wardd, its hello, opening the store and the sync may take together. */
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
    /**
     * `typedCall` with the device's pulls answered from this session's wardd, or with
     * `UNSERVED_ENTRY_ACK` when there is none. A pull is never answered with `Cancel`.
     */
    call: Messages.TypedCall;
    /** The synced wardd connection, absent when the method goes on without wardd. */
    client?: WarddClient;
    /** The device for a further wardd conversation, limited to `allowed`. */
    relay: (allowed: readonly Messages.MessageKey[], op: string) => OnDeviceCall;
};

type WithWarddSessionOptions = {
    wardd?: WarddSession;
    /** Go on without wardd when it is unreachable, refuses or is late, instead of failing. */
    failOpen: boolean;
    /** What wardd may put on the device while it syncs the session. */
    syncAllow: readonly Messages.MessageKey[];
};

/**
 * wardd for the length of one method call. With `wardd` given, it syncs this device session
 * through wardd within WARDD_SESSION_SYNC_TIMEOUT (connect, hello, open the store, sync), then
 * runs `fn`, whose device calls get their pulls answered from the same connection, each within
 * WARDD_SESSION_PULL_TIMEOUT.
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
    const relay = (allowed: readonly Messages.MessageKey[], op: string): OnDeviceCall => {
        const device = createRelayDevice({ cmd, allowed, op });

        return message => gate.track(() => device(message));
    };

    let client: WarddClient | undefined;
    if (wardd) {
        // Kept outside the action, so a timeout can close a connection the action still holds.
        const started: { client?: WarddClient } = {};
        try {
            client = await scheduleAction(
                async signal => {
                    started.client = await WarddClient.connect({
                        url: wardd.url,
                        token: wardd.token,
                        signal,
                    });
                    await openWardStore({
                        client: started.client,
                        cmd,
                        wallet: wardd,
                        trackDeviceCall: gate.track,
                    });
                    await started.client.call('sync', { rejoin: false }, relay(syncAllow, 'sync'));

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
    const serveEntry = async (
        request: Messages.WardEntryRequest,
    ): Promise<Messages.WardEntryAck> => {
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
    };

    const call = (async (
        type: Messages.MessageKey,
        expected: Messages.MessageKey | Messages.MessageKey[],
        message: Record<string, unknown> = {},
    ) => {
        let response = await cmd.relayCall(type, message);
        while (response.type === 'WardEntryRequest') {
            response = await cmd.relayCall('WardEntryAck', await serveEntry(response.message));
        }
        const expectedTypes: readonly string[] = Array.isArray(expected) ? expected : [expected];
        if (!expectedTypes.includes(response.type)) {
            throw ERRORS.TypedError(
                'Runtime',
                `assertType: Response of unexpected type: ${response.type}. Should be ${expected}`,
            );
        }

        return response;
    }) as Messages.TypedCall;

    try {
        return await fn({ call, client: session, relay });
    } catch (error) {
        throw toConnectError(error);
    } finally {
        session?.close();
    }
};
