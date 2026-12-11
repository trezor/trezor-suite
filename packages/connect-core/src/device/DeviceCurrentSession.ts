// original file https://github.com/trezor/connect/blob/develop/src/js/device/DeviceCommands.js

import { DEVICE, type WardProvider, normalizeButtonRequestPayload } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import type { Logger } from '@trezor/logger';
import { MessagesSchema as Messages, redactMessage } from '@trezor/protobuf';
import { Assert } from '@trezor/schema-utils';
import {
    type MessageResponse,
    type Session,
    TRANSPORT,
    type Transport,
    isErrorWithoutDeviceInteraction,
} from '@trezor/transport-common';
import { scheduleAction } from '@trezor/utils';

import type { IDevice } from '../types/idevice';
import type { TypedCallProvider } from '../types/typed-call-provider';

type AbortableOptions = {
    timeout?: number;
    signal?: AbortSignal;
};

const allowedCallsBeforeInitialize: Messages.MessageKey[] = [
    // Preventive Cancel
    'Cancel',
    // At the beginning of each call either Initialize or GetFeatures is called.
    'Initialize',
    'GetFeatures',
    // After one of the two above there might be optionally some of these
    'GetFirmwareHash',
    'ChangeLanguage',
    'DataChunkAck',
    // During firmware update, we can call these messages
    'RebootToBootloader',
    'FirmwareErase',
    'FirmwareUpload',
    // Wallet recovery may also be called before Initialize
    'RecoveryDevice',
    // Factory reset
    'WipeDevice',
    // There are other, which are allowed by firmware (ApplySettings,...) but we do not use them this way in connect.
];

const isExpectedResponse = <Key extends Messages.MessageKey | Messages.MessageKey[]>(
    response: Pick<MessageResponse, 'type'>,
    expected: Key,
): response is Extract<MessageResponse, { type: Key extends Array<any> ? Key[number] : Key }> =>
    (Array.isArray(expected) ? expected : expected.split('|')).includes(response.type);

const success = <T>(payload: T) => ({ success: true as const, payload });
const error = (error: Error) => ({ success: false as const, error });
const nestedError = (cause: Error) => error(ERRORS.nestError(cause));
const fail = (msg: string) =>
    error(isErrorWithoutDeviceInteraction(msg) ? new ERRORS.TransportError(msg) : new Error(msg));

export type { TypedCallProvider } from '../types/typed-call-provider';

/** What `relayCall` hands back to the relay instead of handling: the WARD conversation's pulls. */
const RELAY_PASS_THROUGH = ['WardEntryRequest', 'WardChainRequest'];

const RELAY_SYNC = [
    'WardSync',
    'WardVerifyChain',
    'WardRollForward',
    'WardCatchUp',
    'WardChainLinkAck',
] as const;

/**
 * What a relay may put on the device during each wardd method: the messages wardd's conversation
 * for that method sends (`packages/wardd/src/host.ts`), the answers to the device's pulls
 * (`WardChainLinkAck`, `WardEntryAck`) included. Anything else -- another method's message,
 * GetPublicKey, a silent GetAddress, SignTx -- is refused here without reaching the device, so
 * whatever answers on wardd's socket can neither drive the wallet nor make one method do another's
 * work. Every method that syncs lists `WardCatchUp`: a wardd without a WM (the MVP) syncs through
 * it. A REJOIN is further limited by its field: see `relayRefusal`.
 *
 * Keep in step with the Python and Rust relay bindings (`trezorlib.ward_relay.DEVICE_CALLS`,
 * `ward_relay::DEVICE_CALLS`); each pins the table in a test.
 */
export const RELAY_DEVICE_CALLS: Readonly<Record<string, readonly string[]>> = {
    // without a wardId, the wallet is the device's own
    openStore: ['WardSync'],
    sync: RELAY_SYNC,
    catchUp: ['WardCatchUp', 'WardChainLinkAck'],
    // a sync before and after every transition published
    flush: [...RELAY_SYNC, 'WardFlushQueue', 'WardEntryAck'],
    // with `sync`: the sync that adopts the result published
    applyResult: RELAY_SYNC,
    // a revert needs the WM, so its closing sync never catches up
    revert: ['WardSync', 'WardRollback', 'WardChainLinkAck', 'WardVerifyChain', 'WardRollForward'],
    // a wardd started with --adversarial-tests only; nothing `catchUp` may not send
    adversarialCatchUpToOlderHead: ['WardCatchUp', 'WardChainLinkAck'],
};

/** The wardd call a relayed message belongs to: its method, and the params the relay sent it. */
export type RelayContext = { method: string; params: Record<string, unknown> };

/**
 * Why a relay may not put `type` on the device during `relay`'s call, or `undefined` when it may.
 * Beyond `RELAY_DEVICE_CALLS`: a `WardVerifyChain` with `fork_counter` is a REJOIN, which discards
 * the device's changes above the fork, and only a `sync` the caller asked to rejoin
 * (`rejoin: true`) may send one.
 */
export const relayRefusal = (
    { method, params }: RelayContext,
    type: string,
    msg: Record<string, unknown>,
): string | undefined => {
    const allowed = Object.entries(RELAY_DEVICE_CALLS).find(([m]) => m === method)?.[1] ?? [];
    if (!allowed.includes(type)) return `a relay may not send ${type} during ${method}`;
    const rejoin =
        type === 'WardVerifyChain' && msg.fork_counter !== undefined && msg.fork_counter !== null;
    if (rejoin && !(method === 'sync' && params.rejoin === true)) {
        return `a relay may not send a rejoin during ${method} without rejoin: true`;
    }
};

export class DeviceCurrentSession implements TypedCallProvider {
    private readonly device: IDevice;
    private readonly transport: Transport;
    private readonly session: Session;
    private readonly logger: Logger;

    private disposed?: Error;
    private callPromise?: Promise<unknown>;
    private abortController?: AbortController;
    private callWardProvider?: WardProvider;

    constructor(device: IDevice, transport: Transport, session: Session, logger: Logger) {
        this.device = device;
        this.transport = transport;
        this.session = session;
        this.logger = logger;

        transport.deviceEvents.once(device.transportPath, e => {
            if (!this.disposed) {
                this.disposed = ERRORS.TypedError(
                    e.type === TRANSPORT.DEVICE_DISCONNECTED
                        ? 'Device_Disconnected'
                        : 'Device_UsedElsewhere',
                );
                this.abortController?.abort(this.disposed);
            }
        });
    }

    isDisposed() {
        return !!this.disposed;
    }

    async typedCall(
        type: Messages.WireInMessage,
        expectedType: Messages.WireOutMessage | Messages.WireOutMessage[],
        msg: Messages.MessagePayload<Messages.WireInMessage> = {},
    ) {
        const deviceSessionId =
            this.device.getThpState()?.sessionId || this.device?.features?.session_id;
        if (!allowedCallsBeforeInitialize.includes(type) && !deviceSessionId) {
            console.error(
                'Runtime',
                `typedCall: Device not initialized when calling ${type}. call Initialize first`,
            );
        }
        // Assert message type
        // msg is allowed to be undefined for some calls, in that case the schema is an empty object
        Assert(Messages.MessageType.properties[type], msg);

        const payload = await this.runCallLoop(type, msg, []);
        const receivedType = payload.type;

        if (isExpectedResponse(payload, expectedType)) {
            return payload;
        } else {
            // handle possible race condition - Bridge may have some unread message in buffer, read it
            // TODO could be possible to remove
            await scheduleAction(
                abort =>
                    this.transport.receive({
                        session: this.session,
                        protocol: this.device.protocol,
                        thpState: this.device.getThpState(),
                        signal: abort,
                    }),
                { timeout: 500 },
            ).catch(() => {});

            throw ERRORS.TypedError(
                'Runtime',
                `assertType: Response of unexpected type: ${receivedType}. Should be ${expectedType}`,
            );
        }
    }

    /**
     * Answers the WARD pulls of every call made inside `fn` from `provider` rather than from the
     * `wardProvider` Core registered at init. It is for a method that brings its own WARD source
     * for the length of its call -- a wardd session it synced for that call -- while its device
     * calls stay plain `typedCall`s. A relay is unaffected: its pulls are returned to the relay.
     */
    async withWardProvider<T>(provider: WardProvider, fn: () => Promise<T>): Promise<T> {
        if (this.callWardProvider) {
            throw ERRORS.TypedError('Runtime', 'a WARD provider is already set for this call');
        }
        this.callWardProvider = provider;
        try {
            return await fn();
        } finally {
            this.callWardProvider = undefined;
        }
    }

    private async runCallLoop(
        type: Messages.MessageKey,
        msg: Record<string, unknown>,
        passThrough: readonly string[],
    ) {
        this.abortController = new AbortController();
        const { signal } = this.abortController;
        const abortPromise = new Promise<Error>(resolve =>
            signal.addEventListener('abort', () => resolve(signal.reason)),
        );
        const callPromise = this.callLoop(type, msg as never, abortPromise, passThrough);
        this.callPromise = callPromise;
        const response = await callPromise;
        this.callPromise = undefined;
        this.abortController = undefined;

        if (!response.success) throw response.error;

        return response.payload;
    }

    /**
     * A call made on behalf of a RELAY -- `wardRelay`, which carries a conversation between the
     * device and the local WARD service. Two differences from `typedCall`, and only these:
     *
     * - ANY RESPONSE TYPE is returned, since the relay forwards whatever the device said and the
     *   service, not this layer, knows what it expected;
     * - WARD PULLS ARE RETURNED, not answered. `WardEntryRequest` / `WardChainRequest` are the
     *   conversation itself, owned by the service holding the replica. Answering them here, from the
     *   registered `wardProvider`, would be answering the service's question behind its back -- and
     *   a provider backed by that same service would wait on the conversation it is inside of.
     *
     * Everything the user is involved in -- button requests, PIN, passphrase -- is handled exactly
     * as for any other call. A `Failure` throws, as from `typedCall`.
     */
    relayCall(type: string, msg: Record<string, unknown>, relay: RelayContext) {
        const refusal = relayRefusal(relay, type, msg);
        if (refusal) {
            return Promise.reject(ERRORS.TypedError('Method_InvalidParameter', refusal));
        }
        const schema = Messages.MessageType.properties[type as Messages.MessageKey];
        if (!schema) {
            return Promise.reject(
                ERRORS.TypedError('Method_InvalidParameter', `unknown message ${type}`),
            );
        }
        Assert(schema, msg);

        return this.runCallLoop(type as Messages.MessageKey, msg, RELAY_PASS_THROUGH);
    }

    private async callLoop<T extends Messages.MessageKey>(
        type: T,
        msg: Messages.MessagePayload<T>,
        abortPromise: Promise<Error>,
        passThrough: readonly string[] = [],
    ) {
        let [name, data] = [type, msg];
        let pinUnlocked = false;

        while (true) {
            // note: tested on 24.7.2024 and whatever is written below this line is still valid
            // We do not support T1B1 <1.9.0 but we still need Features even from not supported devices to determine your version
            // and tell you that update is required.
            // Edge-case: T1B1 + bootloader < 1.4.0 doesn't know the "GetFeatures" message yet and it will send no response to its
            // transport response is pending endlessly, calling any other message will end up with "device call in progress"
            // set the timeout for this call so whenever it happens "unacquired device" will be created instead
            // next time device should be called together with "Initialize" (calling "acquireDevice" from the UI)
            const timeout = this.device.possibleT1 && name === 'GetFeatures' ? 3_000 : undefined;

            const callPromise = this.call(name, data, { timeout });

            const [abortedDuringCall, response] = await Promise.race([
                callPromise.then(res => [false, res] as const),
                abortPromise.then(res => [true, nestedError(res)] as const),
            ]);

            if (name === 'ButtonAck' && abortedDuringCall && !this.disposed) {
                // transport is currently in "call-read" state, update sync bit
                this.device.getThpState()?.sync('send', 'Cancel');
                await this.send('Cancel', {});
            }

            await callPromise;

            if (this.disposed) return nestedError(this.disposed);

            if (!response.success) return response;

            const res = response.payload;

            if (passThrough.includes(res.type)) return success(res);

            switch (res.type) {
                case 'Failure': {
                    const { code, message } = res.message;

                    // handling corner-case T1B1 + bootloader < 1.4.0 (above)
                    // if GetFeatures fails try Initialize instead
                    if (name === 'GetFeatures' && code === 'Failure_UnexpectedMessage') {
                        [name, data] = ['Initialize', {}];
                        break;
                    }

                    const err =
                        message ||
                        // T1B1 does not send any message in firmware update
                        // https://github.com/trezor/trezor-firmware/issues/1334
                        (code === 'Failure_FirmwareError' && 'Firmware installation failed') ||
                        // Failure_ActionCancelled message could be also missing
                        // https://github.com/trezor/connect/issues/865
                        (code === 'Failure_ActionCancelled' && 'Action cancelled by user') ||
                        'Failure_UnknownMessage';

                    // pass code and message from firmware error
                    return error(new ERRORS.TrezorError(code || 'Failure_UnknownCode', err));
                }
                case 'ButtonRequest': {
                    if (res.message.code === 'ButtonRequest_PassphraseEntry') {
                        this.device.emit(DEVICE.PASSPHRASE_ON_DEVICE);
                    } else {
                        this.device.emit(DEVICE.BUTTON, {
                            device: this.device,
                            payload: normalizeButtonRequestPayload(res.message),
                        });
                    }

                    [name, data] = ['ButtonAck', {}];
                    break;
                }
                case 'PinMatrixRequest': {
                    const promptRes = await Promise.race([
                        this.device.prompt(DEVICE.PIN, { type: res.message.type }),
                        abortPromise.then(nestedError),
                    ]);

                    if (!promptRes.success) {
                        const cancelRes = await this.call('Cancel', {});

                        return cancelRes.success ? promptRes : cancelRes;
                    }

                    pinUnlocked = true;
                    [name, data] = ['PinMatrixAck', { pin: promptRes.payload }];
                    break;
                }
                case 'PassphraseRequest': {
                    const promptRes = await Promise.race([
                        this.device.prompt(DEVICE.PASSPHRASE, {}),
                        abortPromise.then(nestedError),
                    ]);

                    if (!promptRes.success) {
                        const cancelRes = await this.call('Cancel', {});

                        return cancelRes.success ? promptRes : cancelRes;
                    }

                    const payload = promptRes.payload.passphraseOnDevice
                        ? { on_device: true }
                        : { passphrase: promptRes.payload.value.normalize('NFKD') };

                    [name, data] = ['PassphraseAck', payload];
                    break;
                }
                case 'WardEntryRequest': {
                    // WARD's PULL model: the device interrupts the call to ask the host for the
                    // leaf at a keyed path, and resumes once it has the ack. Answered by the
                    // `wardProvider` Core registered at init -- no UI, unlike its neighbours here.
                    // A method that set its own provider (`withWardProvider`) answers instead.
                    const { callWardProvider } = this;
                    const request = res.message;
                    const answer = callWardProvider
                        ? Promise.resolve()
                              .then(() => callWardProvider.serveEntry(request))
                              .then(success, error)
                        : this.device.prompt(DEVICE.WARD_ENTRY, { request });
                    const promptRes = await Promise.race([answer, abortPromise.then(nestedError)]);

                    if (!promptRes.success) {
                        const cancelRes = await this.call('Cancel', {});

                        return cancelRes.success ? promptRes : cancelRes;
                    }

                    [name, data] = ['WardEntryAck', promptRes.payload];
                    break;
                }
                case 'WordRequest': {
                    const promptRes = await Promise.race([
                        this.device.prompt(DEVICE.WORD, { type: res.message.type }),
                        abortPromise.then(nestedError),
                    ]);

                    if (!promptRes.success) {
                        const cancelRes = await this.call('Cancel', {});

                        return cancelRes.success ? promptRes : cancelRes;
                    }

                    [name, data] = ['WordAck', { word: promptRes.payload }];
                    break;
                }
                default: {
                    // reload features after successful PIN; TODO improve
                    if (!this.disposed && pinUnlocked && !this.device.features.unlocked) {
                        await this.device.getFeatures().catch(() => {});
                    }

                    return success(res);
                }
            }
        }
    }

    async call(name: string, data: Record<string, unknown>, options: AbortableOptions = {}) {
        if (this.disposed) return Promise.resolve(nestedError(this.disposed));

        this.logger.debug('Sending', name, redactMessage(name, data));

        const result = await this.transport.call({
            name,
            data,
            session: this.session,
            protocol: this.device.protocol,
            thpState: this.device.getThpState(),
            ...options,
        });

        if (result.success) {
            const { type, message } = result.payload;
            this.logger.debug('Received', type, redactMessage(type, message));
        } else {
            // result.error.message is not propagated to higher levels, only logged here. webusb/node-bridge may return message with additional information
            this.logger.warn('Received transport error', result.error.code, result.error.message);
        }

        return result.success
            ? success(result.payload)
            : fail(result.error.message || result.error.code);
    }

    async send(name: string, data: Record<string, unknown>, options: AbortableOptions = {}) {
        if (this.disposed) return Promise.resolve(nestedError(this.disposed));

        const result = await this.transport.send({
            name,
            data,
            session: this.session,
            protocol: this.device.protocol,
            thpState: this.device.getThpState(),
            ...options,
        });

        return result.success
            ? success(result.payload)
            : fail(result.error.message || result.error.code);
    }

    async receive(options: AbortableOptions = {}) {
        if (this.disposed) return Promise.resolve(nestedError(this.disposed));

        const result = await this.transport.receive({
            session: this.session,
            protocol: this.device.protocol,
            thpState: this.device.getThpState(),
            ...options,
        });

        return result.success
            ? success(result.payload)
            : fail(result.error.message || result.error.code);
    }

    cancelCall() {
        return this.call('Cancel', {});
    }

    async abort(reason: Error) {
        this.abortController?.abort(reason);
        await this.callPromise;
        this.disposed = reason;
    }
}
