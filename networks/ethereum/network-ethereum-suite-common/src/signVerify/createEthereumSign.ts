import type { DeviceIdentity } from '@trezor/connect-common';
import type { EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import {
    type SignVerifyReporterDep,
    withReadyDevice,
} from '@trezor/network-module-suite-common-types';

import {
    type EthereumSignParams,
    type EthereumSignResult,
    type SignEthereumMessageDep,
} from './createSignEthereumMessage';

export type EthereumSignContext = {
    networkSymbol: EthereumNetworkSymbol;
    // The ready device, `undefined` when none can sign now.
    device: DeviceIdentity | undefined;
};

export type EthereumSignDeps = SignEthereumMessageDep & SignVerifyReporterDep;

export type EthereumSign = (
    context: EthereumSignContext,
    params: EthereumSignParams,
) => Promise<EthereumSignResult>;

export type EthereumSignDep = {
    ethereumSign: EthereumSign;
};

export const createEthereumSign =
    (deps: EthereumSignDeps): EthereumSign =>
    async ({ networkSymbol, device }, params) => {
        const result = await withReadyDevice(device, 'signMessage', readyDevice =>
            deps.signEthereumMessage({ ...params, device: readyDevice }),
        );
        deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex: params.hex }, result);

        return result;
    };
