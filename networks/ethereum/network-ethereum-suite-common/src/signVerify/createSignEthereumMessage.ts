import { type DeviceIdentity, type GetTrezorConnectDep } from '@trezor/connect-common';
import {
    type SignError,
    type SignedMessage,
    connectErrorToSignVerifyError,
} from '@trezor/network-module-suite-common-types';
import { type Result, err, ok } from '@trezor/type-utils';

export type SignEthereumMessageDeps = GetTrezorConnectDep<'ethereumSignMessage'>;

export type EthereumSignParams = {
    /** An Ethereum account has a single address: the path of the account itself. */
    path: string;
    message: string;
    hex: boolean;
};

export type SignEthereumMessageParams = EthereumSignParams & {
    device: DeviceIdentity;
};

export type EthereumSignResult = Result<SignedMessage, SignError>;

export type SignEthereumMessage = (
    params: SignEthereumMessageParams,
) => Promise<EthereumSignResult>;

export type SignEthereumMessageDep = {
    signEthereumMessage: SignEthereumMessage;
};

export const createSignEthereumMessage =
    (deps: SignEthereumMessageDeps): SignEthereumMessage =>
    async ({ device, path, message, hex }) => {
        const response = await deps.getTrezorConnect().ethereumSignMessage({
            device,
            path,
            message,
            hex,
        });

        return response.success
            ? ok(response.payload)
            : err(connectErrorToSignVerifyError(response.error));
    };

export const injectSignEthereumMessage = (services: any): SignEthereumMessageDep => ({
    signEthereumMessage: services.signEthereumMessage,
});
