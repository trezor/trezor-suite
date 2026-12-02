import type { DeviceIdentity } from '@trezor/connect-common';
import type { EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import { type SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';

import {
    type EthereumVerifyParams,
    type EthereumVerifyResult,
    type VerifyEthereumMessageDep,
} from './createVerifyEthereumMessage';

export type EthereumVerifyContext = {
    networkSymbol: EthereumNetworkSymbol;
    device: DeviceIdentity;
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
        const result = await deps.verifyEthereumMessage({ ...params, device });
        deps.signVerifyReporter.reportVerify({ symbol: networkSymbol, hex: params.hex }, result);

        return result;
    };
