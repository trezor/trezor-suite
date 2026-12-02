import { type DeviceIdentity, type GetTrezorConnectDep } from '@trezor/connect-common';
import {
    type VerifyError,
    connectErrorToSignVerifyError,
} from '@trezor/network-module-suite-common-types';
import { type Result, err, ok } from '@trezor/type-utils';

export type VerifyEthereumMessageDeps = GetTrezorConnectDep<'ethereumVerifyMessage'>;

export type EthereumVerifyParams = {
    address: string;
    message: string;
    signature: string;
    hex: boolean;
};

export type VerifyEthereumMessageParams = EthereumVerifyParams & {
    device: DeviceIdentity;
};

export type EthereumVerifyResult = Result<void, VerifyError>;

export type VerifyEthereumMessage = (
    params: VerifyEthereumMessageParams,
) => Promise<EthereumVerifyResult>;

export type VerifyEthereumMessageDep = {
    verifyEthereumMessage: VerifyEthereumMessage;
};

export const createVerifyEthereumMessage =
    (deps: VerifyEthereumMessageDeps): VerifyEthereumMessage =>
    async ({ device, address, message, signature, hex }) => {
        const response = await deps.getTrezorConnect().ethereumVerifyMessage({
            device,
            address,
            message,
            signature,
            hex,
        });

        return response.success ? ok() : err(connectErrorToSignVerifyError(response.error));
    };

export const injectVerifyEthereumMessage = (services: any): VerifyEthereumMessageDep => ({
    verifyEthereumMessage: services.verifyEthereumMessage,
});
