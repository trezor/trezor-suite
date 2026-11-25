import { asDeviceUniquePath } from '@trezor/connect-common';
import { type Logger, noopCreateLogger } from '@trezor/logger';
import { REDACTED_PLACEHOLDER } from '@trezor/protobuf';
import { PathPublic, Session } from '@trezor/transport-common';

import { Device } from './Device';
import { DeviceCurrentSession } from './DeviceCurrentSession';

const { createTestTransport } = global.JestMocks;

const createLoggerMock = (): jest.Mocked<Logger> => ({
    info: jest.fn(),
    debug: jest.fn(),
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
});

const createSession = () => {
    const transport = createTestTransport();
    const logger = createLoggerMock();
    const device = new Device({
        id: asDeviceUniquePath('ABCD'),
        transport,
        descriptor: { path: PathPublic('1'), type: 1, session: null, apiType: 'usb' },
        createLogger: noopCreateLogger,
    });
    const session = new DeviceCurrentSession(device, transport, Session('1'), logger);

    return { session, transport, logger };
};

const respondWith = (
    transport: ReturnType<typeof createTestTransport>,
    type: string,
    message: unknown,
) => jest.spyOn(transport, 'call').mockResolvedValue({ success: true, payload: { type, message } });

describe('DeviceCurrentSession', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('logging of a call', () => {
        it('logs a sent message without its secrets and sends the original one', async () => {
            const { session, transport, logger } = createSession();
            const callMock = respondWith(transport, 'Success', { message: 'ok' });

            await session.call('PassphraseAck', { passphrase: 'correct horse' });

            expect(logger.debug).toHaveBeenCalledWith('Sending', 'PassphraseAck', {
                passphrase: REDACTED_PLACEHOLDER,
            });
            expect(callMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'PassphraseAck',
                    data: { passphrase: 'correct horse' },
                }),
            );
        });

        it('logs the passphrase of a THP session as redacted', async () => {
            const { session, transport, logger } = createSession();
            respondWith(transport, 'Success', { message: 'ok' });

            await session.call('ThpCreateNewSession', {
                passphrase: 'hidden wallet',
                derive_cardano: true,
            });

            expect(logger.debug).toHaveBeenCalledWith('Sending', 'ThpCreateNewSession', {
                passphrase: REDACTED_PLACEHOLDER,
                derive_cardano: true,
            });
        });

        it('logs a received message without its keys and returns the original one', async () => {
            const { session, transport, logger } = createSession();
            const message = { node: { depth: 3 }, xpub: 'xpub123', root_fingerprint: 1234 };
            respondWith(transport, 'PublicKey', message);

            const result = await session.call('GetPublicKey', { address_n: [44, 0, 0] });

            expect(logger.debug).toHaveBeenCalledWith('Received', 'PublicKey', {
                node: REDACTED_PLACEHOLDER,
                xpub: REDACTED_PLACEHOLDER,
                root_fingerprint: REDACTED_PLACEHOLDER,
            });
            expect(result).toEqual({ success: true, payload: { type: 'PublicKey', message } });
        });

        it('logs the addresses and amounts nested in a transaction as redacted', async () => {
            const { session, transport, logger } = createSession();
            respondWith(transport, 'TxRequest', { request_type: 'TXOUTPUT' });

            await session.call('TxAck', {
                tx: {
                    outputs: [
                        { address: 'bc1qexample', amount: 5678, script_type: 'PAYTOADDRESS' },
                    ],
                },
            });

            expect(logger.debug).toHaveBeenCalledWith('Sending', 'TxAck', {
                tx: {
                    outputs: [
                        {
                            address: REDACTED_PLACEHOLDER,
                            amount: REDACTED_PLACEHOLDER,
                            script_type: 'PAYTOADDRESS',
                        },
                    ],
                },
            });
            expect(logger.debug).toHaveBeenCalledWith('Received', 'TxRequest', {
                request_type: 'TXOUTPUT',
            });
        });

        it('logs the identity of the device as redacted', async () => {
            const { session, transport, logger } = createSession();
            respondWith(transport, 'Features', { device_id: 'ABC', label: 'my wallet' });

            await session.call('GetFeatures', {});

            expect(logger.debug).toHaveBeenCalledWith('Received', 'Features', REDACTED_PLACEHOLDER);
        });

        it('does not log a secret anywhere', async () => {
            const { session, transport, logger } = createSession();
            respondWith(transport, 'PublicKey', {
                xpub: 'xpub-secret',
                descriptor: 'descriptor-secret',
            });

            await session.call('PassphraseAck', { passphrase: 'passphrase-secret' });

            const loggedText = JSON.stringify([
                logger.debug.mock.calls,
                logger.info.mock.calls,
                logger.log.mock.calls,
                logger.warn.mock.calls,
                logger.error.mock.calls,
            ]);

            expect(loggedText).not.toContain('passphrase-secret');
            expect(loggedText).not.toContain('xpub-secret');
            expect(loggedText).not.toContain('descriptor-secret');
        });
    });
});
