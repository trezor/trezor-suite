import {
    type BitcoinSignDeps,
    type BitcoinVerifyDeps,
    createBitcoinSign,
    createBitcoinVerify,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import { type SignVerify } from '@trezor/network-module-suite-native-types';

import { createBitcoinSignVerifyComponent } from './createBitcoinSignVerifyComponent';

export type SignVerifyDeps = BitcoinSignDeps & BitcoinVerifyDeps;

export const createSignVerify = (deps: SignVerifyDeps): SignVerify<BitcoinNetworkSymbol> => ({
    Component: createBitcoinSignVerifyComponent({
        bitcoinSign: createBitcoinSign(deps),
        bitcoinVerify: createBitcoinVerify(deps),
    }),
});
