import { type TrezorConnectCallable, asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import type { BitcoinLikeDerivationPath } from '@trezor/network-bitcoin-types';
import type { AccountType } from '@trezor/network-module-suite-common-types';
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
    const reportSign = jest.fn();
    const deps = createMockDeps<BitcoinSignDeps>({
        getTrezorConnect: () => ({ signMessage }),
        signVerifyReporter: { reportSign, reportVerify: jest.fn() },
    });

    return { deps, signMessage, reportSign };
};

const sign = (
    deps: BitcoinSignDeps,
    hex: boolean,
    format: BitcoinSignatureFormat = 'trezor',
    accountType: AccountType = 'normal',
) =>
    createBitcoinSign(deps)(
        { networkSymbol: asNetworkSymbol('btc'), accountType, device: DEVICE },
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

    describe('reporting', () => {
        it('reports the input format and the signature format', async () => {
            const { deps, reportSign } = createDeps();

            const result = await sign(deps, true, 'electrum');

            expect(reportSign).toHaveBeenCalledTimes(1);
            expect(reportSign).toHaveBeenCalledWith(
                { networkSymbol: 'btc', hex: true, signatureFormat: 'electrum' },
                result,
            );
        });

        it('leaves the signature format out for an account not offered the choice', async () => {
            const { deps, reportSign } = createDeps();

            await sign(deps, false, 'trezor', 'legacy');

            expect(reportSign).toHaveBeenCalledWith(
                { networkSymbol: 'btc', hex: false, signatureFormat: undefined },
                expect.anything(),
            );
        });

        it('reports a failed sign with the signature format', async () => {
            const { deps, signMessage, reportSign } = createDeps();
            signMessage.mockResolvedValue({
                success: false,
                error: { message: 'Signing failed', code: 'Failure_DataError' },
            });

            const result = await sign(deps, false);

            expect(reportSign).toHaveBeenCalledTimes(1);
            expect(reportSign).toHaveBeenCalledWith(
                { networkSymbol: 'btc', hex: false, signatureFormat: 'trezor' },
                result,
            );
        });

        it('never reports the message or the path', async () => {
            const { deps, reportSign } = createDeps();

            await sign(deps, false);

            const reported = JSON.stringify(reportSign.mock.calls);

            expect(reported).not.toContain(MESSAGE);
            expect(reported).not.toContain(PATH);
        });
    });
});
