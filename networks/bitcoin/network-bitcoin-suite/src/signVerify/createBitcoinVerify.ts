import { type SignVerifyReporterDep, withReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type BitcoinVerifyParams,
    type BitcoinVerifyResult,
    type VerifyBitcoinMessageDep,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';

export type BitcoinVerifyContext = {
    networkSymbol: BitcoinNetworkSymbol;
    device: TrezorDevice | undefined;
};

export type BitcoinVerifyDeps = VerifyBitcoinMessageDep & SignVerifyReporterDep;

export type BitcoinVerify = (
    context: BitcoinVerifyContext,
    params: BitcoinVerifyParams,
) => Promise<BitcoinVerifyResult>;

export type BitcoinVerifyDep = {
    bitcoinVerify: BitcoinVerify;
};

export const createBitcoinVerify =
    (deps: BitcoinVerifyDeps): BitcoinVerify =>
    async ({ networkSymbol, device }, params) => {
        const result = await withReadyDevice(device, 'verifyMessage', readyDevice =>
            deps.verifyBitcoinMessage(networkSymbol, { ...params, device: readyDevice }),
        );
        deps.signVerifyReporter.reportVerify({ symbol: networkSymbol, hex: params.hex }, result);

        return result;
    };
