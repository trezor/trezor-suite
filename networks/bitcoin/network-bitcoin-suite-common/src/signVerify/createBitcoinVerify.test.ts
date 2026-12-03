import { type TrezorConnectCallable, asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import type { BitcoinLikeAddress } from '@trezor/network-bitcoin-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type BitcoinLikeSignature } from './bitcoinLikeSignature';
import { type BitcoinVerifyDeps, createBitcoinVerify } from './createBitcoinVerify';

const ADDRESS = 'ADDRESS' as BitcoinLikeAddress;
const MESSAGE = 'MESSAGE';
const SIGNATURE = 'SIGNATURE' as BitcoinLikeSignature;

const DEVICE = { path: asDeviceUniquePath('DEVICE_PATH') };

const createDeps = () => {
    const verifyMessage = mock<TrezorConnectCallable['verifyMessage']>(() =>
        Promise.resolve({
            success: true,
            payload: { message: MESSAGE },
        }),
    );
    const deps = createMockDeps<BitcoinVerifyDeps>({
        getTrezorConnect: () => ({ verifyMessage }),
        signVerifyReporter: { reportSign: jest.fn(), reportVerify: jest.fn() },
    });

    return { deps, verifyMessage };
};

describe(createBitcoinVerify.name, () => {
    describe('hex format', () => {
        it('verifies against the same reading of the message', async () => {
            const { deps, verifyMessage } = createDeps();

            await createBitcoinVerify(deps)(
                { networkSymbol: asNetworkSymbol('btc'), device: DEVICE },
                { address: ADDRESS, message: MESSAGE, signature: SIGNATURE, hex: true },
            );

            expect(verifyMessage).toHaveBeenLastCalledWith(
                expect.objectContaining({
                    address: ADDRESS,
                    message: MESSAGE,
                    signature: SIGNATURE,
                    hex: true,
                }),
            );
        });
    });
});
