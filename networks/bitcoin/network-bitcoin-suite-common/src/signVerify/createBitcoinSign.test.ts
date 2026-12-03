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

describe(createBitcoinSign.name, () => {
    let signMessage: jest.MockedFunction<TrezorConnectCallable['signMessage']>;
    let deps: BitcoinSignDeps;

    beforeEach(() => {
        signMessage = mock<TrezorConnectCallable['signMessage']>();
        deps = createMockDeps<BitcoinSignDeps>({
            getTrezorConnect: () => ({ signMessage }),
            signVerifyReporter: { reportSign: jest.fn(), reportVerify: jest.fn() },
        });
    });

    const connect = () => ({ signMessage });

    const sign = (hex = false, format: BitcoinSignatureFormat = 'trezor') =>
        createBitcoinSign(deps)(
            { networkSymbol: asNetworkSymbol('btc'), accountType: 'normal', device: DEVICE },
            {
                path: PATH,
                message: MESSAGE,
                hex,
                format,
            },
        );

    it.each([
        { format: 'trezor', noScriptType: false },
        { format: 'electrum', noScriptType: true },
    ] as const)('signs with the selected $format format', async ({ format, noScriptType }) => {
        signMessage.mockResolvedValue({
            success: true,
            payload: { address: ADDRESS, signature: SIGNATURE },
        });

        await sign(false, format);

        expect(signMessage).toHaveBeenCalledWith(
            expect.objectContaining({ no_script_type: noScriptType }),
        );
    });

    describe('hex format', () => {
        it('hands the message to the device as hex when the switch is on', async () => {
            signMessage.mockResolvedValue({
                success: true,
                payload: { address: ADDRESS, signature: SIGNATURE },
            });

            await sign(true);

            expect(connect().signMessage).toHaveBeenLastCalledWith(
                expect.objectContaining({ message: MESSAGE, hex: true, no_script_type: false }),
            );
        });

        it('hands it over as text when the switch is off', async () => {
            signMessage.mockResolvedValue({
                success: true,
                payload: { address: ADDRESS, signature: SIGNATURE },
            });

            await sign();

            expect(connect().signMessage).toHaveBeenLastCalledWith(
                expect.objectContaining({ message: MESSAGE, hex: false }),
            );
        });
    });
});
