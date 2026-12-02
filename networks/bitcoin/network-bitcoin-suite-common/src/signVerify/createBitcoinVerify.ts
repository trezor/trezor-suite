import type { DeviceIdentity } from '@trezor/connect-common';
import type { BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import {
    type SignVerifyReporterDep,
    withReadyDevice,
} from '@trezor/network-module-suite-common-types';

import {
    type BitcoinVerifyParams,
    type BitcoinVerifyResult,
    type VerifyBitcoinMessageDep,
} from './createVerifyBitcoinMessage';

export type BitcoinVerifyContext = {
    networkSymbol: BitcoinNetworkSymbol;
    // The ready device, `undefined` when none can verify now.
    device: DeviceIdentity | undefined;
};

export type BitcoinVerifyDeps = VerifyBitcoinMessageDep & SignVerifyReporterDep;

export type BitcoinVerify = (
    context: BitcoinVerifyContext,
    params: BitcoinVerifyParams,
) => Promise<BitcoinVerifyResult>;

export type BitcoinVerifyDep = {
    bitcoinVerify: BitcoinVerify;
};

export const createBitcoinVerify =
    (deps: BitcoinVerifyDeps): BitcoinVerify =>
    async ({ networkSymbol, device }, params) => {
        const result = await withReadyDevice(device, 'verifyMessage', readyDevice =>
            deps.verifyBitcoinMessage(networkSymbol, { ...params, device: readyDevice }),
        );
        deps.signVerifyReporter.reportVerify({ symbol: networkSymbol, hex: params.hex }, result);

        return result;
    };
