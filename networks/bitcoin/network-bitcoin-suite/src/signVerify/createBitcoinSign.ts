import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type BitcoinSignParams,
    type BitcoinSignResult,
    type BitcoinSignatureFormat,
    type SignBitcoinMessageDep,
    getBitcoinSignatureFormats,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

export type BitcoinSignContext = SignVerifyProps<BitcoinNetworkSymbol> & {
    device: TrezorDevice | undefined;
};

export type BitcoinSignDeps = SignBitcoinMessageDep & SignVerifyReporterDep;

export type BitcoinSign = (
    context: BitcoinSignContext,
    params: BitcoinSignParams & { format: BitcoinSignatureFormat },
) => Promise<BitcoinSignResult>;

export type BitcoinSignDep = {
    bitcoinSign: BitcoinSign;
};

export const createBitcoinSign =
    (deps: BitcoinSignDeps): BitcoinSign =>
    async ({ networkSymbol, account, device }, params) => {
        const readyDeviceResult = getReadyDevice(device, 'signMessage');
        const result = readyDeviceResult.success
            ? await deps.signBitcoinMessage(networkSymbol, {
                  ...params,
                  device: readyDeviceResult.payload,
              })
            : readyDeviceResult;
        const formats = getBitcoinSignatureFormats(networkSymbol, account.accountType);
        deps.signVerifyReporter.reportSign(
            {
                symbol: networkSymbol,
                hex: params.hex,
                // Only an account offering the choice reports the picked format.
                signatureFormat: formats.length > 1 ? params.format : undefined,
            },
            result,
        );

        return result;
    };
