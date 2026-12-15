import {
    UI_EVENTS,
    UI_REQUESTS,
    UI_RESPONSE,
    type UiResponseSolanaBlockhash,
} from '@trezor/connect-common';

import { v0Message, v1Message } from './__fixtures__/solanaMessages';
import SolanaSignTransaction from './solanaSignTransaction';
import type { MethodContext } from '../../../core/AbstractMethod';
import type { Device } from '../../../device/Device';
import { createUiPromiseManager } from '../../../utils/uiPromiseManager';

const serializedV1Tx = `${v1Message}${'00'.repeat(64)}`;
const serializedV0Tx = `01${'00'.repeat(64)}${v0Message}`;

const feePayer = 'GcUy7n96V4CLEupSJGAd2KbkR2bpmEfrBxpCzqy4Sfcr';
const signature = 'ab'.repeat(64);
const recentBlockhash = 'EkSnNWid2cvwEVnVx9aBqawnmiCNiDgp3gUdkDPTKN1N';
const recentBlockhashHex = 'cc490e928cd2e3873bb343fc95da33179ca60f4dbf46c2c36e91299d55d4e6b9';

const createMethod = (serializedTx: string, params: Record<string, unknown> = {}) =>
    new SolanaSignTransaction({
        payload: {
            method: 'solanaSignTransaction',
            path: "m/44'/501'/0'/0'",
            serializedTx,
            ...params,
        },
    } as any);

const createDevice = (version: [number, number, number]) =>
    ({
        features: {
            internal_model: 'T3T1',
            major_version: version[0],
            minor_version: version[1],
            patch_version: version[2],
        },
        firmwareStatus: 'valid',
        isBootloader: () => false,
        isSeedless: () => false,
        getVersion: () => version,
    }) as unknown as Device;

const checkFirmwareRange = (serializedTx: string, version: [number, number, number]) => {
    const method = createMethod(serializedTx);
    method.setDevice(createDevice(version));

    return method.checkFirmwareRange();
};

type SignParams = {
    serializedTx?: string;
    serialize?: boolean;
    // Whether the device asks for a blockhash, which it does not for a durable nonce.
    deviceAsks?: boolean;
    callerResponse?: UiResponseSolanaBlockhash['payload'];
};

const sign = ({
    serializedTx = serializedV0Tx,
    serialize = false,
    deviceAsks = true,
    callerResponse = { success: true, payload: { blockhash: recentBlockhash } },
}: SignParams = {}) => {
    const typedCall = jest.fn((type: string, _expected: unknown, _msg?: unknown) => {
        switch (type) {
            case 'SolanaGetAddress':
                return Promise.resolve({ type: 'SolanaAddress', message: { address: feePayer } });
            case 'SolanaSignTx':
                return Promise.resolve(
                    deviceAsks
                        ? { type: 'SolanaBlockhashRequest', message: {} }
                        : { type: 'SolanaTxSignature', message: { signature } },
                );
            case 'SolanaBlockhash':
                return Promise.resolve({ type: 'SolanaTxSignature', message: { signature } });
            default:
                return Promise.reject(new Error(`unexpected ${type}`));
        }
    });
    const device = {
        ...createDevice([2, 14, 0]),
        getCommands: () => ({ typedCall }),
        toMessageObject: () => ({}),
    } as unknown as Device;

    const uiPromises = createUiPromiseManager();
    const requests: string[] = [];
    const sendCoreMessage: MethodContext['sendCoreMessage'] = message => {
        if (message.type !== UI_REQUESTS.REQUEST_SOLANA_BLOCKHASH) return;

        requests.push(message.type);
        uiPromises.resolve({
            type: UI_RESPONSE.RECEIVE_SOLANA_BLOCKHASH,
            payload: callerResponse,
            requestId: message.requestId,
        });
    };

    const method = createMethod(serializedTx, { serialize, replaceBlockhash: true });
    method.setDevice(device);
    const result = method.run({ sendCoreMessage, createUiPromise: uiPromises.create });

    return { result, typedCall, requests };
};

describe('SolanaSignTransaction', () => {
    it('requires a firmware update for a v1 transaction on firmware without v1 support', () => {
        expect(checkFirmwareRange(serializedV1Tx, [2, 13, 0])).toBe(UI_EVENTS.FIRMWARE_OLD);
    });

    it('accepts a v1 transaction on firmware with v1 support', () => {
        expect(checkFirmwareRange(serializedV1Tx, [2, 13, 1])).toBeUndefined();
    });

    it('does not require v1 support for a v0 transaction', () => {
        expect(checkFirmwareRange(v0Message, [2, 13, 0])).toBeUndefined();
    });

    describe('replaceBlockhash', () => {
        it('answers the device with the blockhash the caller provides', async () => {
            const { result, typedCall, requests } = sign();

            await expect(result).resolves.toEqual({ signature, blockhash: recentBlockhash });
            expect(requests).toEqual([UI_REQUESTS.REQUEST_SOLANA_BLOCKHASH]);
            expect(typedCall).toHaveBeenCalledWith(
                'SolanaSignTx',
                expect.anything(),
                expect.objectContaining({ replace_blockhash: true }),
            );
            expect(typedCall).toHaveBeenCalledWith('SolanaBlockhash', 'SolanaTxSignature', {
                blockhash: recentBlockhashHex,
            });
        });

        it('signs the transaction as it is when the device does not ask', async () => {
            const { result, typedCall, requests } = sign({ deviceAsks: false });

            await expect(result).resolves.toEqual({ signature, blockhash: undefined });
            expect(requests).toEqual([]);
            expect(typedCall).not.toHaveBeenCalledWith(
                'SolanaBlockhash',
                expect.anything(),
                expect.anything(),
            );
        });

        it.each([
            ['v0', serializedV0Tx],
            ['v1', serializedV1Tx],
        ])('serializes a %s transaction with the new blockhash', async (_, serializedTx) => {
            const { result } = sign({ serializedTx, serialize: true });

            const { serializedTx: signedTx, blockhash } = await result;
            expect(blockhash).toBe(recentBlockhash);
            expect(signedTx).toContain(recentBlockhashHex);
            expect(signedTx).toContain(signature);
        });

        it('fails with the error the caller answers with', async () => {
            const { result } = sign({
                callerResponse: {
                    success: false,
                    error: { code: 'Backend_Error', message: 'No blockhash' },
                },
            });

            await expect(result).rejects.toMatchObject({
                code: 'Backend_Error',
                message: 'No blockhash',
            });
        });

        it('rejects a value that is not a blockhash', async () => {
            const { result, typedCall } = sign({
                callerResponse: { success: true, payload: { blockhash: 'not-a-blockhash' } },
            });

            await expect(result).rejects.toMatchObject({ code: 'Method_InvalidParameter' });
            expect(typedCall).not.toHaveBeenCalledWith(
                'SolanaBlockhash',
                expect.anything(),
                expect.anything(),
            );
        });
    });
});
