import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type EthereumSignParams,
    type EthereumSignResult,
    type SignEthereumMessageDep,
} from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';

export type EthereumSignContext = {
    networkSymbol: EthereumNetworkSymbol;
    device: TrezorDevice | undefined;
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
        const readyDeviceResult = getReadyDevice(device, 'signMessage');
        const result = readyDeviceResult.success
            ? await deps.signEthereumMessage({ ...params, device: readyDeviceResult.payload })
            : readyDeviceResult;
        deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex: params.hex }, result);

        return result;
    };
