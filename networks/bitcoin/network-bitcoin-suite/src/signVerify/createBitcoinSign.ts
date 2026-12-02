import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type BitcoinSignatureFormat,
    type SignBitcoinMessageDep,
    getBitcoinSignatureFormats,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

export type BitcoinSignParams = SignVerifyProps<BitcoinNetworkSymbol> & {
    device: TrezorDevice | undefined;
    path: string;
    message: string;
    hex: boolean;
    format: BitcoinSignatureFormat;
};

export type BitcoinSignDeps = SignBitcoinMessageDep & SignVerifyReporterDep;

export type BitcoinSign = (
    params: BitcoinSignParams,
) => ReturnType<SignBitcoinMessageDep['signBitcoinMessage']>;

export type BitcoinSignDep = {
    bitcoinSign: BitcoinSign;
};

export const createBitcoinSign =
    (deps: BitcoinSignDeps): BitcoinSign =>
    async ({ networkSymbol, account, device, path, message, hex, format }) => {
        const readyDevice = getReadyDevice(device, 'signMessage');
        const result = readyDevice.success
            ? await deps.signBitcoinMessage(networkSymbol, {
                  device: readyDevice.payload,
                  path,
                  message,
                  hex,
                  format,
              })
            : readyDevice;
        const formats = getBitcoinSignatureFormats(networkSymbol, account.accountType);
        deps.signVerifyReporter.reportSign(
            {
                symbol: networkSymbol,
                hex,
                // Only an account offering the choice reports the picked format.
                signatureFormat: formats.length > 1 ? format : undefined,
            },
            result,
        );

        return result;
    };
