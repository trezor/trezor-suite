import { type DeviceIdentity, type GetTrezorConnectDep } from '@trezor/connect-common';
import type { EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import {
    type SignError,
    type SignVerifyReporterDep,
    type SignedMessage,
    connectErrorToSignVerifyError,
} from '@trezor/network-module-suite-common-types';
import { type Result, err, ok } from '@trezor/type-utils';

export type EthereumSignContext = {
    networkSymbol: EthereumNetworkSymbol;
    device: DeviceIdentity;
};

export type EthereumSignParams = {
    /** An Ethereum account has a single address: the path of the account itself. */
    path: string;
    message: string;
    hex: boolean;
};

export type EthereumSignResult = Result<SignedMessage, SignError>;

export type EthereumSignDeps = GetTrezorConnectDep<'ethereumSignMessage'> & SignVerifyReporterDep;

export type EthereumSign = (
    context: EthereumSignContext,
    params: EthereumSignParams,
) => Promise<EthereumSignResult>;

export type EthereumSignDep = {
    ethereumSign: EthereumSign;
};

export const createEthereumSign =
    (deps: EthereumSignDeps): EthereumSign =>
    async ({ networkSymbol, device }, { path, message, hex }) => {
        const response = await deps.getTrezorConnect().ethereumSignMessage({
            device,
            path,
            message,
            hex,
        });
        const result: EthereumSignResult = response.success
            ? ok(response.payload)
            : err(connectErrorToSignVerifyError(response.error));
        deps.signVerifyReporter.reportSign({ symbol: networkSymbol, hex }, result);

        return result;
    };
