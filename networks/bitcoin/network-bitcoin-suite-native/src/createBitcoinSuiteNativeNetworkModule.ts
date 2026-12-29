import {
    type BitcoinSignDeps,
    type BitcoinSuiteCommonNetworkModule,
    type BitcoinSuiteCommonNetworkModuleDeps,
    type BitcoinVerifyDeps,
    type FetchBitcoinUtxoTransactionsDeps,
    createBitcoinSign,
    createBitcoinSuiteCommonNetworkModule,
    createBitcoinVerify,
    createFetchBitcoinUtxoTransactions,
} from '@trezor/network-bitcoin-suite-common';
import { supportedBitcoinNetworks } from '@trezor/network-bitcoin-types';
import {
    type SuiteNativeNetworkModule,
    createNetworkModuleSuiteNative,
} from '@trezor/network-module-suite-native-types';

import { createCoinControlPicker } from './send/coinControl/createCoinControlPicker';
import { createBitcoinSignComponent } from './signVerify/createBitcoinSignComponent';
import { createBitcoinVerifyComponent } from './signVerify/createBitcoinVerifyComponent';

export type BitcoinSuiteNativeNetworkModuleDeps = BitcoinSuiteCommonNetworkModuleDeps &
    BitcoinSignDeps &
    BitcoinVerifyDeps &
    FetchBitcoinUtxoTransactionsDeps;

export type BitcoinSuiteNativeNetworkModule =
    SuiteNativeNetworkModule<BitcoinSuiteCommonNetworkModule>;

export const createBitcoinSuiteNativeNetworkModule = (
    deps: BitcoinSuiteNativeNetworkModuleDeps,
): BitcoinSuiteNativeNetworkModule =>
    createNetworkModuleSuiteNative(
        createBitcoinSuiteCommonNetworkModule(deps),
        supportedBitcoinNetworks,
        {
            signVerify: {
                Sign: createBitcoinSignComponent({
                    bitcoinSign: createBitcoinSign(deps),
                    signVerifyReporter: deps.signVerifyReporter,
                }),
                Verify: createBitcoinVerifyComponent({
                    bitcoinVerify: createBitcoinVerify(deps),
                    signVerifyReporter: deps.signVerifyReporter,
                }),
            },
            coinControlPicker: createCoinControlPicker({
                fetchBitcoinUtxoTransactions: createFetchBitcoinUtxoTransactions(deps),
            }),
        },
    );
