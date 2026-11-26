import { v1 as v1Protocol } from '@trezor/protocol';

import {
    AbstractTransport,
    type AbstractTransportMethodParams,
    type AbstractTransportParams,
    type ReadWriteError,
} from './abstract';
import {
    type AbstractApi,
    type AbstractApiArgsOmitPath,
    type OpenDeviceChannel,
} from '../api/abstract';
import { TRANSPORT } from '../constants';
import * as ERRORS from '../errors';
import { SessionsBackground } from '../sessions/background';
import { SessionsClient } from '../sessions/client';
import { type SessionsBackgroundInterface } from '../sessions/types';
import { callThpMessage, parseThpMessage, receiveThpMessage, sendThpMessage } from '../thp';
import { type AsyncResultWithTypedError, type MessageResponse, type Session } from '../types';
import { receiveAndParse } from '../utils/receive';
import { error, success } from '../utils/result';
import { buildMessage, createChunks, sendChunks } from '../utils/send';

interface ConstructorParams extends AbstractTransportParams {
    api: AbstractApi;
}

/**
 * Abstract class for transports with abstract api (webusb, nodeusb, udp, react-native).
 */
export abstract class AbstractApiTransport extends AbstractTransport {
    // sessions client is a standardized interface for communicating with sessions backend
    // which can live in couple of context (shared worker, local module, websocket server etc)
    protected sessionsClient: SessionsClient;
    protected sessionsBackground: SessionsBackgroundInterface;

    protected api: AbstractApi;

    constructor({ api, ...rest }: ConstructorParams) {
        super(rest);
        this.api = api;
        this.sessionsBackground = new SessionsBackground();
        this.sessionsClient = new SessionsClient(this.sessionsBackground);
    }

    get apiType() {
        return this.api.type;
    }

    public init({ signal }: AbstractTransportMethodParams<'init'> = {}) {
        return this.scheduleAction(
            async () => {
                this.sessionsClient.setBackground(this.sessionsBackground);
                const handshakeRes = await this.sessionsClient.handshake();
                this.stopped = !handshakeRes.success;

                return handshakeRes;
            },
            { signal },
        );
    }

    public listen() {
        if (this.listening) {
            return error({ code: ERRORS.ALREADY_LISTENING });
        }

        this.api.listen();

        this.listening = true;

        // 1. transport api reports descriptors change
        this.api.on('transport-interface-change', descriptors => {
            this.logger?.debug('new descriptors from api', descriptors);
            // 2. we signal this to sessions background
            this.sessionsClient.enumerateDone({
                descriptors,
            });
        });
        // 3. based on 2.sessions background distributes information about descriptors change to all clients
        this.sessionsClient.on('descriptors', descriptors => {
            this.logger?.debug('new descriptors from background', descriptors);
            // 4. we propagate new descriptors to higher levels
            this.handleDescriptorsChange(descriptors);
        });

        this.sessionsClient.on('releaseRequest', descriptor => {
            this.deviceEvents.emit(descriptor.path, { type: TRANSPORT.DEVICE_REQUEST_RELEASE });
        });

        return success(undefined);
    }

    public enumerate({ signal }: AbstractTransportMethodParams<'enumerate'> = {}) {
        return this.scheduleAction(
            async signal => {
                // enumerate usb api
                const enumerateResult = await this.api.enumerate(signal);

                if (!enumerateResult.success) {
                    return enumerateResult;
                }
                // partial descriptors with path
                const descriptors = enumerateResult.payload;

                // inform sessions background about occupied paths and get descriptors back
                const enumerateDoneResponse = await this.sessionsClient.enumerateDone({
                    descriptors,
                });

                return success(enumerateDoneResponse.payload.descriptors);
            },
            { signal },
        );
    }

    public acquire({ input, signal }: AbstractTransportMethodParams<'acquire'>) {
        return this.scheduleAction(
            async signal => {
                const { path } = input;

                const acquireIntentResponse = await this.sessionsClient.acquireIntent(input);

                if (!acquireIntentResponse.success) {
                    return error({ code: acquireIntentResponse.error.code });
                }

                const reset = !!input.previous;
                const openDeviceResult = await this.api.openDevice(
                    acquireIntentResponse.payload.path,
                    {
                        reset,
                        signal,
                        channel: 'read',
                    },
                );

                if (!openDeviceResult.success) {
                    // release the lock taken by acquireIntent without committing a
                    // session, otherwise the device deadlocks on the next acquire
                    await this.sessionsClient.acquireDone({
                        path,
                        session: acquireIntentResponse.payload.session,
                        abort: true,
                    });

                    return openDeviceResult;
                }

                const acquireDoneResponse = await this.sessionsClient.acquireDone({
                    path,
                    session: acquireIntentResponse.payload.session,
                    sessionOwner: this.id,
                });

                // the session was not committed, e.g. the next acquire of this device took over
                // after this one's lock timed out
                if (!acquireDoneResponse.success) {
                    return error({ code: acquireDoneResponse.error.code });
                }

                return success(acquireIntentResponse.payload.session);
            },
            { signal },
            [ERRORS.DEVICE_DISCONNECTED_DURING_ACTION, ERRORS.SESSION_WRONG_PREVIOUS],
        );
    }

    public subscribe({
        path,
        channels,
        signal,
    }: {
        path: any;
        channels: OpenDeviceChannel[];
        signal?: AbortSignal;
    }) {
        return this.scheduleAction(
            async signal => {
                const entries = await Promise.all(
                    channels.map(async channel => {
                        try {
                            const res = await this.api.openDevice(path, {
                                reset: false,
                                signal,
                                channel,
                            });

                            return [channel, res.success];
                        } catch {
                            return [channel, false];
                        }
                    }),
                );

                const map = Object.fromEntries(entries);

                return success(map as Record<OpenDeviceChannel, boolean>);
            },
            { signal },
        );
    }

    public release({ path: _, session, signal }: AbstractTransportMethodParams<'release'>) {
        return this.scheduleAction(
            async () => {
                const releaseIntentResponse = await this.sessionsClient.releaseIntent({
                    session,
                });

                if (!releaseIntentResponse.success) {
                    return error({ code: releaseIntentResponse.error.code });
                }

                try {
                    await this.api.closeDevice(releaseIntentResponse.payload.path, {
                        channel: 'read',
                    });
                } catch (err) {
                    // releaseDone below releases the session anyway, so the release
                    // itself succeeded, as in releaseSync
                    this.logger?.error(this.name, 'release: closeDevice error: ', err);
                } finally {
                    // always reached, even when closeDevice failed, so the lock
                    // taken by releaseIntent is freed
                    await this.sessionsClient.releaseDone({
                        path: releaseIntentResponse.payload.path,
                        releaseId: releaseIntentResponse.payload.releaseId,
                    });
                }

                return success(null);
            },
            { signal },
        );
    }

    public releaseSync(session: Session) {
        // Obviously not sync as was advertised. Also looks a bit weird but should be the same as before.
        this.sessionsClient
            .releaseIntent({ session })
            .then(async res => {
                if (!res.success) return;

                try {
                    await this.api.closeDevice(res.payload.path, { channel: 'read' });
                } finally {
                    // Without releaseDone, the lock taken by releaseIntent is held until it times
                    // out and the device stays marked as used by a session that nobody holds
                    // anymore. Hence also when closeDevice failed (the device may be gone already).
                    await this.sessionsClient.releaseDone({
                        path: res.payload.path,
                        releaseId: res.payload.releaseId,
                    });
                }
            })
            // nobody awaits this chain; an unhandled rejection would crash a Node host
            // (nodeusb/udp) by default
            .catch(err => this.logger?.error(this.name, 'releaseSync error: ', err));
    }

    public call({
        session,
        name,
        data,
        protocol: customProtocol,
        thpState,
        signal,
        timeout,
    }: AbstractTransportMethodParams<'call'>): AsyncResultWithTypedError<
        MessageResponse,
        ReadWriteError
    > {
        return this.scheduleAction(
            async signal => {
                const handleError = (error: string) => {
                    // if user revokes usb permissions in browser we need a way how propagate that the device was technically disconnected,
                    if (error === ERRORS.DEVICE_DISCONNECTED_DURING_ACTION) {
                        this.enumerate();
                    }
                };
                const getPathBySessionResponse = await this.sessionsClient.getPathBySession({
                    session,
                });
                if (!getPathBySessionResponse.success) {
                    // session not found means that device was disconnected
                    if (getPathBySessionResponse.error.code === 'session not found') {
                        return error({ code: ERRORS.DEVICE_DISCONNECTED_DURING_ACTION });
                    }

                    return error({ code: ERRORS.UNEXPECTED_ERROR });
                }
                const { path } = getPathBySessionResponse.payload;

                const protocol = customProtocol || v1Protocol;
                const bytes = buildMessage({
                    name,
                    data,
                    protocol,
                    thpState,
                });
                const [, chunkHeader] = protocol.getHeaders(bytes);
                const chunks = createChunks(
                    bytes,
                    chunkHeader,
                    this.api.nativeWriteChunking ? 0 : this.api.chunkSize,
                );
                let progress = 0;
                const apiWrite = (...[chunk, options]: AbstractApiArgsOmitPath<'write'>) => {
                    if (chunks.length > 1) {
                        progress++;
                        this.emit(TRANSPORT.SEND_MESSAGE_PROGRESS, progress / chunks.length);
                    }

                    return this.api.write(path, chunk, {
                        ...options,
                        signal: options?.signal || signal,
                    });
                };

                const apiRead = (...[options]: AbstractApiArgsOmitPath<'read'>) =>
                    this.api.read(path, { ...options, signal: options?.signal || signal });

                if (protocol.name === 'v2') {
                    const prevNonce = thpState?.sendNonce;
                    const callResult = await callThpMessage({
                        thpState,
                        chunks,
                        apiWrite,
                        apiRead,
                        signal,
                        logger: this.logger,
                    });
                    if (!callResult.success) {
                        handleError(callResult.error.code);

                        return callResult;
                    }

                    // sync bit and nonce updated by Cancel
                    if (prevNonce === thpState?.sendNonce) {
                        thpState?.sync('send', name);
                    }
                    const message = parseThpMessage({
                        decoded: callResult.payload,
                        thpState,
                    });
                    thpState?.sync('recv', message.type);

                    return success(message);
                }
                const sendResult = await sendChunks(chunks, apiWrite);

                if (!sendResult.success) {
                    handleError(sendResult.error.code);

                    return sendResult;
                }

                const readResult = await receiveAndParse(apiRead, protocol);

                if (!readResult.success) {
                    handleError(readResult.error.code);

                    return readResult;
                }

                return readResult;
            },
            { signal, graceful: true, timeout },
        );
    }

    public send({
        data,
        session,
        name,
        protocol: customProtocol,
        thpState,
        signal,
        timeout,
    }: AbstractTransportMethodParams<'send'>): AsyncResultWithTypedError<
        undefined,
        ReadWriteError
    > {
        return this.scheduleAction(
            async signal => {
                const getPathBySessionResponse = await this.sessionsClient.getPathBySession({
                    session,
                });
                if (!getPathBySessionResponse.success) {
                    return error({ code: getPathBySessionResponse.error.code });
                }
                const { path } = getPathBySessionResponse.payload;

                const protocol = customProtocol || v1Protocol;
                const bytes = buildMessage({
                    name,
                    data,
                    protocol,
                    thpState,
                });
                const [_, chunkHeader] = protocol.getHeaders(bytes);

                const chunks = createChunks(
                    bytes,
                    chunkHeader,
                    this.api.nativeWriteChunking ? 0 : this.api.chunkSize,
                );
                let progress = 0;
                const apiWrite = (...[chunk, options]: AbstractApiArgsOmitPath<'write'>) => {
                    if (chunks.length > 1) {
                        progress++;
                        this.emit(TRANSPORT.SEND_MESSAGE_PROGRESS, progress / chunks.length);
                    }

                    return this.api.write(path, chunk, {
                        ...options,
                        signal: options?.signal || signal,
                    });
                };
                const apiRead = (...[options]: AbstractApiArgsOmitPath<'read'>) =>
                    this.api.read(path, { ...options, signal: options?.signal || signal });

                let sendResult;
                if (protocol.name === 'v2') {
                    sendResult = await sendThpMessage({
                        thpState,
                        skipAck: true,
                        chunks,
                        apiWrite,
                        apiRead,
                        signal,
                        logger: this.logger,
                    });
                    if (thpState) {
                        if (thpState.isPiggybackAckEnabled) {
                            thpState.enablePiggybackAck(false);
                        }
                        thpState.sync('send', name);
                    }
                } else {
                    sendResult = await sendChunks(chunks, apiWrite);
                }

                if (!sendResult.success) {
                    if (sendResult.error.code === ERRORS.DEVICE_DISCONNECTED_DURING_ACTION) {
                        this.enumerate();
                    }
                }

                return sendResult;
            },
            { signal, graceful: true, timeout },
        );
    }

    public receive({
        session,
        protocol: customProtocol,
        thpState,
        signal,
        timeout,
    }: AbstractTransportMethodParams<'receive'>): AsyncResultWithTypedError<
        MessageResponse,
        ReadWriteError
    > {
        return this.scheduleAction(
            async signal => {
                const getPathBySessionResponse = await this.sessionsClient.getPathBySession({
                    session,
                });
                if (!getPathBySessionResponse.success) {
                    return error({ code: getPathBySessionResponse.error.code });
                }
                const { path } = getPathBySessionResponse.payload;

                const apiRead = (...[options]: AbstractApiArgsOmitPath<'read'>) =>
                    this.api.read(path, { ...options, signal: options?.signal || signal });

                const apiWrite = (...[chunk, options]: AbstractApiArgsOmitPath<'write'>) =>
                    this.api.write(path, chunk, {
                        ...options,
                        signal: options?.signal || signal,
                    });

                const protocol = customProtocol || v1Protocol;
                if (protocol.name === 'v2') {
                    const decoded = await receiveThpMessage({
                        thpState,
                        skipAck: true,
                        apiWrite,
                        apiRead,
                        signal,
                        logger: this.logger,
                    });

                    if (!decoded.success) {
                        return decoded;
                    }

                    const message = parseThpMessage({
                        decoded: decoded.payload,
                        thpState,
                    });

                    return success(message);
                }

                const message = await receiveAndParse(apiRead, protocol);

                if (!message.success) {
                    if (message.error.code === ERRORS.DEVICE_DISCONNECTED_DURING_ACTION) {
                        this.enumerate();
                    }
                }

                return message;
            },
            { signal, graceful: true, timeout },
        );
    }

    releaseDevice(session: Session) {
        return this.sessionsClient
            .getPathBySession({
                session,
            })
            .then(response => {
                if (response.success) {
                    return this.api.closeDevice(response.payload.path, { channel: 'read' });
                }

                return success(undefined);
            });
    }

    stop() {
        if (!this.stopped) {
            this.api.once('transport-interface-change', () => {
                this.logger?.debug('device connected after transport stopped, goodbye...');
            });
        }
        super.stop();
        // note:
        // not disposing sessionClient on purpose. on window reload, transport.stop is called. we do not want to clear sessions background data in this case because
        // there might be another client connected to it. When the last client disconnects, the background disposes itself.
        this.api.dispose();
    }
}
