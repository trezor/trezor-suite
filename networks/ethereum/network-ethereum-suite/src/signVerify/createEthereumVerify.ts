import { type SignVerifyReporterDep, getReadyDevice } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type VerifyEthereumMessageDep } from '@trezor/network-ethereum-suite-common';
import { type EthereumNetworkSymbol } from '@trezor/network-ethereum-types';

export type EthereumVerifyParams = {
    networkSymbol: EthereumNetworkSymbol;
    device: TrezorDevice | undefined;
    address: string;
    message: string;
    signature: string;
    hex: boolean;
};

export type EthereumVerifyDeps = VerifyEthereumMessageDep & SignVerifyReporterDep;

export type EthereumVerify = (
    params: EthereumVerifyParams,
) => ReturnType<VerifyEthereumMessageDep['verifyEthereumMessage']>;

export type EthereumVerifyDep = {
    ethereumVerify: EthereumVerify;
};

export const createEthereumVerify =
    (deps: EthereumVerifyDeps): EthereumVerify =>
    async ({ networkSymbol, device, address, message, signature, hex }) => {
        const readyDevice = getReadyDevice(device, 'verifyMessage');
        const result = readyDevice.success
            ? await deps.verifyEthereumMessage({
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
