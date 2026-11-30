import { type TrezorConnectCallable, asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import type { BitcoinLikeAddress } from '@trezor/network-bitcoin-types';

import { type BitcoinLikeSignature } from './bitcoinLikeSignature';
import {
    type VerifyBitcoinMessageDeps,
    createVerifyBitcoinMessage,
} from './createVerifyBitcoinMessage';

const ADDRESS = 'ADDRESS' as BitcoinLikeAddress;
const MESSAGE = 'MESSAGE';
const SIGNATURE = 'SIGNATURE' as BitcoinLikeSignature;

const DEVICE = { path: asDeviceUniquePath('DEVICE_PATH') };

describe(createVerifyBitcoinMessage.name, () => {
    let verifyMessage: jest.MockedFunction<TrezorConnectCallable['verifyMessage']>;
    let deps: VerifyBitcoinMessageDeps;

    beforeEach(() => {
        verifyMessage = mock<TrezorConnectCallable['verifyMessage']>();
        deps = createMockDeps<VerifyBitcoinMessageDeps>({
            getTrezorConnect: () => ({ verifyMessage }),
        });
    });

    const connect = () => ({ verifyMessage });

    describe('hex format', () => {
        it('verifies against the same reading of the message', async () => {
            verifyMessage.mockResolvedValue({ success: true, payload: { message: MESSAGE } });

            await createVerifyBitcoinMessage(deps)('btc', {
                device: DEVICE,
                address: ADDRESS,
                message: MESSAGE,
                signature: SIGNATURE,
                hex: true,
            });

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
