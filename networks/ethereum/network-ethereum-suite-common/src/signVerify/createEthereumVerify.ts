import type { DeviceIdentity } from '@trezor/connect-common';
import type { EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import {
    type SignVerifyReporterDep,
    withReadyDevice,
} from '@trezor/network-module-suite-common-types';

import {
    type EthereumVerifyParams,
    type EthereumVerifyResult,
    type VerifyEthereumMessageDep,
} from './createVerifyEthereumMessage';

export type EthereumVerifyContext = {
    networkSymbol: EthereumNetworkSymbol;
    // The ready device, `undefined` when none can verify now.
    device: DeviceIdentity | undefined;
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
