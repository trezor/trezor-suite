import {
    type DeviceIdentity,
    type GetTrezorConnectDep,
    asCoinSymbol,
} from '@trezor/connect-common';
import type {
    BitcoinLikeDerivationPath,
    BitcoinNetworkSymbol,
} from '@trezor/network-bitcoin-types';
import {
    type AccountType,
    type SignVerifyError,
    type SignVerifyReporterDep,
    connectErrorToSignVerifyError,
} from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { type Result, err, ok } from '@trezor/type-utils';

import { type BitcoinSignatureFormat, getBitcoinSignatureFormats } from './bitcoinSignatureFormats';

export type BitcoinSignContext = {
    networkSymbol: NetworkSymbol & BitcoinNetworkSymbol;
    accountType: AccountType;
    device: DeviceIdentity;
};

export type BitcoinSignParams = {
    path: BitcoinLikeDerivationPath;
    message: string;
    hex: boolean;
    format: BitcoinSignatureFormat;
};

export type BitcoinSignResult = Result<{ signature: string }, SignVerifyError>;

export type BitcoinSignDeps = GetTrezorConnectDep<'signMessage'> & SignVerifyReporterDep;

export type BitcoinSign = (
    context: BitcoinSignContext,
    params: BitcoinSignParams,
) => Promise<BitcoinSignResult>;

export type BitcoinSignDep = {
    bitcoinSign: BitcoinSign;
};

export const createBitcoinSign =
    (deps: BitcoinSignDeps): BitcoinSign =>
    async ({ networkSymbol, accountType, device }, { path, message, hex, format }) => {
        const response = await deps.getTrezorConnect().signMessage({
            device,
            path,
            coin: asCoinSymbol(networkSymbol),
            message,
            hex,
            no_script_type: format === 'electrum',
        });
        const result: BitcoinSignResult = response.success
            ? ok(response.payload)
            : err(connectErrorToSignVerifyError(response.error));

        const formats = getBitcoinSignatureFormats(networkSymbol, accountType);
        deps.signVerifyReporter.reportSign(
            {
                networkSymbol,
                hex,
                // Only an account offering the choice reports the picked format.
                signatureFormat: formats.length > 1 ? format : undefined,
            },
            result,
        );

        return result;
    };
