import {
    type DeviceIdentity,
    type GetTrezorConnectDep,
    asCoinSymbol,
} from '@trezor/connect-common';
import type { BitcoinLikeAddress, BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import {
    type SignVerifyError,
    type SignVerifyReporterDep,
    connectErrorToSignVerifyError,
} from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { type Result, err, ok } from '@trezor/type-utils';

import { type BitcoinLikeSignature } from './bitcoinLikeSignature';

export type BitcoinVerifyContext = {
    networkSymbol: NetworkSymbol & BitcoinNetworkSymbol;
    device: DeviceIdentity;
};

export type BitcoinVerifyParams = {
    address: BitcoinLikeAddress;
    message: string;
    signature: BitcoinLikeSignature;
    hex: boolean;
};

export type BitcoinVerifyResult = Result<void, SignVerifyError>;

export type BitcoinVerifyDeps = GetTrezorConnectDep<'verifyMessage'> & SignVerifyReporterDep;

export type BitcoinVerify = (
    context: BitcoinVerifyContext,
    params: BitcoinVerifyParams,
) => Promise<BitcoinVerifyResult>;

export type BitcoinVerifyDep = {
    bitcoinVerify: BitcoinVerify;
};

export const createBitcoinVerify =
    (deps: BitcoinVerifyDeps): BitcoinVerify =>
    async ({ networkSymbol, device }, { address, message, signature, hex }) => {
        const response = await deps.getTrezorConnect().verifyMessage({
            device,
            address,
            coin: asCoinSymbol(networkSymbol),
            message,
            signature,
            hex,
        });
        const result: BitcoinVerifyResult = response.success
            ? ok()
            : err(connectErrorToSignVerifyError(response.error));
        deps.signVerifyReporter.reportVerify({ networkSymbol, hex }, result);

        return result;
    };
