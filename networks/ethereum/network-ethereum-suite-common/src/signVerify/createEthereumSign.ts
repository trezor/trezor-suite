import type { DeviceIdentity } from '@trezor/connect-common';
import type { EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import { type SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';

import {
    type EthereumSignParams,
    type EthereumSignResult,
    type SignEthereumMessageDep,
} from './createSignEthereumMessage';

export type EthereumSignContext = {
    networkSymbol: EthereumNetworkSymbol;
    device: DeviceIdentity;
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
        const result = await deps.signEthereumMessage({ ...params, device });
        deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex: params.hex }, result);

        return result;
    };
