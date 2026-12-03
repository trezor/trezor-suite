import { type TrezorConnectCallable, asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import type { BitcoinLikeDerivationPath } from '@trezor/network-bitcoin-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type BitcoinSignatureFormat } from './bitcoinSignatureFormats';
import { type BitcoinSignDeps, createBitcoinSign } from './createBitcoinSign';

const PATH = 'PATH' as BitcoinLikeDerivationPath;
const ADDRESS = 'ADDRESS';
const MESSAGE = 'MESSAGE';
const SIGNATURE = 'SIGNATURE';

const DEVICE = { path: asDeviceUniquePath('DEVICE_PATH') };

const createDeps = () => {
    const signMessage = mock<TrezorConnectCallable['signMessage']>(() =>
        Promise.resolve({
            success: true,
            payload: { address: ADDRESS, signature: SIGNATURE },
        }),
    );
    const deps = createMockDeps<BitcoinSignDeps>({
        getTrezorConnect: () => ({ signMessage }),
        signVerifyReporter: { reportSign: jest.fn(), reportVerify: jest.fn() },
    });

    return { deps, signMessage };
};

const sign = (deps: BitcoinSignDeps, hex: boolean, format: BitcoinSignatureFormat = 'trezor') =>
    createBitcoinSign(deps)(
        { networkSymbol: asNetworkSymbol('btc'), accountType: 'normal', device: DEVICE },
        { path: PATH, message: MESSAGE, hex, format },
    );

describe(createBitcoinSign.name, () => {
    it.each([
        { format: 'trezor', noScriptType: false },
        { format: 'electrum', noScriptType: true },
    ] as const)('signs with the selected $format format', async ({ format, noScriptType }) => {
        const { deps, signMessage } = createDeps();

        await sign(deps, false, format);

        expect(signMessage).toHaveBeenCalledWith(
            expect.objectContaining({ no_script_type: noScriptType }),
        );
    });

    describe('hex format', () => {
        it('hands the message to the device as hex when the switch is on', async () => {
            const { deps, signMessage } = createDeps();

            await sign(deps, true);

            expect(signMessage).toHaveBeenLastCalledWith(
                expect.objectContaining({ message: MESSAGE, hex: true, no_script_type: false }),
            );
        });

        it('hands it over as text when the switch is off', async () => {
            const { deps, signMessage } = createDeps();

            await sign(deps, false);

            expect(signMessage).toHaveBeenLastCalledWith(
                expect.objectContaining({ message: MESSAGE, hex: false }),
            );
        });
    });
});
