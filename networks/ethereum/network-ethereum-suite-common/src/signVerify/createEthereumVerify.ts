import { type DeviceIdentity, type GetTrezorConnectDep } from '@trezor/connect-common';
import type { EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import {
    type SignVerifyError,
    type SignVerifyReporterDep,
    connectErrorToSignVerifyError,
} from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { type Result, err, ok } from '@trezor/type-utils';

export type EthereumVerifyContext = {
    networkSymbol: NetworkSymbol & EthereumNetworkSymbol;
    device: DeviceIdentity;
};

export type EthereumVerifyParams = {
    address: string;
    message: string;
    signature: string;
    hex: boolean;
};

export type EthereumVerifyResult = Result<void, SignVerifyError>;

export type EthereumVerifyDeps = GetTrezorConnectDep<'ethereumVerifyMessage'> &
    SignVerifyReporterDep;

export type EthereumVerify = (
    context: EthereumVerifyContext,
    params: EthereumVerifyParams,
) => Promise<EthereumVerifyResult>;

export type EthereumVerifyDep = {
    ethereumVerify: EthereumVerify;
};

export const createEthereumVerify =
    (deps: EthereumVerifyDeps): EthereumVerify =>
    async ({ networkSymbol, device }, { address, message, signature, hex }) => {
        const response = await deps.getTrezorConnect().ethereumVerifyMessage({
            device,
            address,
            message,
            signature,
            hex,
        });
        const result: EthereumVerifyResult = response.success
            ? ok()
            : err(connectErrorToSignVerifyError(response.error));
        deps.signVerifyReporter.reportVerify({ networkSymbol, hex }, result);

        return result;
    };
