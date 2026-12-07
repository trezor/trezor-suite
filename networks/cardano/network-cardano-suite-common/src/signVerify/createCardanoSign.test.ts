import { CARDANO, asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type CardanoSignDeps, createCardanoSign } from './createCardanoSign';

const deps = createMockDeps<CardanoSignDeps>({
    getTrezorConnect: () => ({
        cardanoSignMessage: () =>
            Promise.resolve({
                success: true,
                payload: {
                    headers: {
                        protected: { 1: CARDANO.ALGORITHM_IDS.EdDSA, address: 'ADDRESS' },
                        unprotected: { hashed: false, version: 1 },
                    },
                    payload: 'PAYLOAD',
                    signature: 'SIGNATURE',
                    pubKey: 'RAW_PUBLIC_KEY',
                    coseSignature: 'COSE_SIGNATURE',
                    coseKey: 'COSE_PUBLIC_KEY',
                },
            }),
    }),
    signVerifyReporter: { reportSign: jest.fn(), reportVerify: jest.fn() },
});

describe(createCardanoSign.name, () => {
    it.each([
        { format: 'raw', pubKey: 'RAW_PUBLIC_KEY' },
        { format: 'cose', pubKey: 'COSE_PUBLIC_KEY' },
    ] as const)('returns the selected $format public key', async ({ format, pubKey }) => {
        const result = await createCardanoSign(deps)(
            {
                networkSymbol: asNetworkSymbol('ada'),
                accountIndex: 0,
                accountType: 'normal',
                device: { path: asDeviceUniquePath('DEVICE_PATH') },
            },
            {
                path: "m/1852'/1815'/0'/0/0",
                message: 'MESSAGE',
                hex: false,
                format,
            },
        );

        expect(result).toEqual({
            success: true,
            payload: { signature: 'COSE_SIGNATURE', pubKey, address: 'ADDRESS' },
        });
    });
});
