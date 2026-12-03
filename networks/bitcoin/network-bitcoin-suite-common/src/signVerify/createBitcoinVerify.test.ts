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
    const reportVerify = jest.fn();
    const deps = createMockDeps<BitcoinVerifyDeps>({
        getTrezorConnect: () => ({ verifyMessage }),
        signVerifyReporter: { reportSign: jest.fn(), reportVerify },
    });

    return { deps, verifyMessage, reportVerify };
};

const verify = (deps: BitcoinVerifyDeps, hex: boolean) =>
    createBitcoinVerify(deps)(
        { networkSymbol: asNetworkSymbol('btc'), device: DEVICE },
        { address: ADDRESS, message: MESSAGE, signature: SIGNATURE, hex },
    );

describe(createBitcoinVerify.name, () => {
    describe('hex format', () => {
        it('verifies against the same reading of the message', async () => {
            const { deps, verifyMessage } = createDeps();

            await verify(deps, true);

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

    describe('reporting', () => {
        it('reports a verify with the input format', async () => {
            const { deps, reportVerify } = createDeps();

            const result = await verify(deps, true);

            expect(reportVerify).toHaveBeenCalledTimes(1);
            expect(reportVerify).toHaveBeenCalledWith({ networkSymbol: 'btc', hex: true }, result);
        });

        it('never reports the message, the address or the signature', async () => {
            const { deps, reportVerify } = createDeps();

            await verify(deps, false);

            const reported = JSON.stringify(reportVerify.mock.calls.map(([params]) => params));

            expect(reported).not.toContain(MESSAGE);
            expect(reported).not.toContain(ADDRESS);
            expect(reported).not.toContain(SIGNATURE);
        });
    });
});
