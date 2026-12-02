import { type SignVerifyReporterDep } from '@suite-common/sign-verify';
import {
    type SignBitcoinMessageDeps,
    type VerifyBitcoinMessageDeps,
    createSignBitcoinMessage,
    createVerifyBitcoinMessage,
} from '@trezor/network-bitcoin-suite-common';
import { type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import { type SignVerify } from '@trezor/network-module-suite-native-types';

import { createBitcoinSign } from './createBitcoinSign';
import { createBitcoinSignVerifyComponent } from './createBitcoinSignVerifyComponent';
import { createBitcoinVerify } from './createBitcoinVerify';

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
