import type { DeviceIdentity } from '@trezor/connect-common';
import type { BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import {
    type AccountType,
    type SignVerifyReporterDep,
    withReadyDevice,
} from '@trezor/network-module-suite-common-types';

import { type BitcoinSignatureFormat, getBitcoinSignatureFormats } from './bitcoinSignatureFormats';
import {
    type BitcoinSignParams,
    type BitcoinSignResult,
    type SignBitcoinMessageDep,
} from './createSignBitcoinMessage';

export type BitcoinSignContext = {
    networkSymbol: BitcoinNetworkSymbol;
    accountType: AccountType;
    // The ready device, `undefined` when none can sign now.
    device: DeviceIdentity | undefined;
};

export type BitcoinSignDeps = SignBitcoinMessageDep & SignVerifyReporterDep;

export type BitcoinSign = (
    context: BitcoinSignContext,
    params: BitcoinSignParams & { format: BitcoinSignatureFormat },
) => Promise<BitcoinSignResult>;

export type BitcoinSignDep = {
    bitcoinSign: BitcoinSign;
};

export const createBitcoinSign =
    (deps: BitcoinSignDeps): BitcoinSign =>
    async ({ networkSymbol, accountType, device }, params) => {
        const result = await withReadyDevice(device, 'signMessage', readyDevice =>
            deps.signBitcoinMessage(networkSymbol, { ...params, device: readyDevice }),
        );
        const formats = getBitcoinSignatureFormats(networkSymbol, accountType);
        deps.signVerifyReporter.reportSign(
            {
                symbol: networkSymbol,
                hex: params.hex,
                // Only an account offering the choice reports the picked format.
                signatureFormat: formats.length > 1 ? params.format : undefined,
            },
            result,
        );

        return result;
    };
