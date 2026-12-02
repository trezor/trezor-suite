import {
    type SignBitcoinMessageDeps,
    type VerifyBitcoinMessageDeps,
    createBitcoinSign,
    createBitcoinVerify,
    createSignBitcoinMessage,
    createVerifyBitcoinMessage,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import { type SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import { type SignVerify } from '@trezor/network-module-suite-native-types';

import { createBitcoinSignVerifyComponent } from './createBitcoinSignVerifyComponent';

export type SignVerifyDeps = SignBitcoinMessageDeps &
    VerifyBitcoinMessageDeps &
    SignVerifyReporterDep;

export const createSignVerify = (deps: SignVerifyDeps): SignVerify<BitcoinNetworkSymbol> => ({
    Component: createBitcoinSignVerifyComponent({
        bitcoinSign: createBitcoinSign({
            signBitcoinMessage: createSignBitcoinMessage(deps),
            signVerifyReporter: deps.signVerifyReporter,
        }),
        bitcoinVerify: createBitcoinVerify({
            verifyBitcoinMessage: createVerifyBitcoinMessage(deps),
            signVerifyReporter: deps.signVerifyReporter,
        }),
    }),
});
