import { type SignVerifyReporterDep, withReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type EthereumVerifyParams,
    type EthereumVerifyResult,
    type VerifyEthereumMessageDep,
} from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';

export type EthereumVerifyContext = {
    networkSymbol: EthereumNetworkSymbol;
    device: TrezorDevice | undefined;
};

export type EthereumVerifyDeps = VerifyEthereumMessageDep & SignVerifyReporterDep;

export type EthereumVerify = (
    context: EthereumVerifyContext,
    params: EthereumVerifyParams,
) => Promise<EthereumVerifyResult>;

export type EthereumVerifyDep = {
    ethereumVerify: EthereumVerify;
};

export const createEthereumVerify =
    (deps: EthereumVerifyDeps): EthereumVerify =>
    async ({ networkSymbol, device }, params) => {
        const result = await withReadyDevice(device, 'verifyMessage', readyDevice =>
            deps.verifyEthereumMessage({ ...params, device: readyDevice }),
        );
        deps.signVerifyReporter.reportVerify({ symbol: networkSymbol, hex: params.hex }, result);

        return result;
    };
