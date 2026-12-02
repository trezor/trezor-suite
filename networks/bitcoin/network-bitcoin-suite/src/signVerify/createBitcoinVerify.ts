import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type VerifyBitcoinMessageDep } from '@trezor/network-bitcoin-suite-common';
import { type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';

export type BitcoinVerifyParams = {
    networkSymbol: BitcoinNetworkSymbol;
    device: TrezorDevice | undefined;
    address: string;
    message: string;
    signature: string;
    hex: boolean;
};

export type BitcoinVerifyDeps = VerifyBitcoinMessageDep & SignVerifyReporterDep;

export type BitcoinVerify = (
    params: BitcoinVerifyParams,
) => ReturnType<VerifyBitcoinMessageDep['verifyBitcoinMessage']>;

export type BitcoinVerifyDep = {
    bitcoinVerify: BitcoinVerify;
};

export const createBitcoinVerify =
    (deps: BitcoinVerifyDeps): BitcoinVerify =>
    async ({ networkSymbol, device, address, message, signature, hex }) => {
        const readyDevice = getReadyDevice(device, 'verifyMessage');
        const result = readyDevice.success
            ? await deps.verifyBitcoinMessage(networkSymbol, {
                  device: readyDevice.payload,
                  address,
                  message,
                  signature,
                  hex,
              })
            : readyDevice;
        deps.signVerifyReporter.reportVerify({ symbol: networkSymbol, hex }, result);

        return result;
    };
