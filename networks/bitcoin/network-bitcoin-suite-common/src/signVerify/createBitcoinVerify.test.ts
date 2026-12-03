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

describe(createBitcoinVerify.name, () => {
    let verifyMessage: jest.MockedFunction<TrezorConnectCallable['verifyMessage']>;
    let deps: BitcoinVerifyDeps;

    beforeEach(() => {
        verifyMessage = mock<TrezorConnectCallable['verifyMessage']>();
        deps = createMockDeps<BitcoinVerifyDeps>({
            getTrezorConnect: () => ({ verifyMessage }),
            signVerifyReporter: { reportSign: jest.fn(), reportVerify: jest.fn() },
        });
    });

    const connect = () => ({ verifyMessage });

    describe('hex format', () => {
        it('verifies against the same reading of the message', async () => {
            verifyMessage.mockResolvedValue({ success: true, payload: { message: MESSAGE } });

            await createBitcoinVerify(deps)(
                { networkSymbol: asNetworkSymbol('btc'), device: DEVICE },
                {
                    address: ADDRESS,
                    message: MESSAGE,
                    signature: SIGNATURE,
                    hex: true,
                },
            );

            expect(connect().verifyMessage).toHaveBeenLastCalledWith(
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
