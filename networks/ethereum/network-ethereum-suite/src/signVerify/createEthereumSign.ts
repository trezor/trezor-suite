import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type SignEthereumMessageDep } from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type { SignVerifyProps } from '@trezor/network-module-suite-types';

export type EthereumSignParams = SignVerifyProps<EthereumNetworkSymbol> & {
    device: TrezorDevice | undefined;
    message: string;
    hex: boolean;
};

export type EthereumSignDeps = SignEthereumMessageDep & SignVerifyReporterDep;

export type EthereumSign = (
    params: EthereumSignParams,
) => ReturnType<SignEthereumMessageDep['signEthereumMessage']>;

export type EthereumSignDep = {
    ethereumSign: EthereumSign;
};

export const createEthereumSign =
    (deps: EthereumSignDeps): EthereumSign =>
    async ({ networkSymbol, account, device, message, hex }) => {
        const readyDevice = getReadyDevice(device, 'signMessage');
        const result = readyDevice.success
            ? await deps.signEthereumMessage({
                  device: readyDevice.payload,
                  path: account.path,
                  message,
                  hex,
              })
            : readyDevice;
        deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex }, result);

        return result;
    };
