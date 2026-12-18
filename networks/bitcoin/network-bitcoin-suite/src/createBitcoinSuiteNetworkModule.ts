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
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';

import { createCoinControlPicker } from './send/coinControl/createCoinControlPicker';
import { createBitcoinSignComponent } from './signVerify/createBitcoinSignComponent';
import { createBitcoinVerifyComponent } from './signVerify/createBitcoinVerifyComponent';

export type BitcoinSuiteNetworkModuleDeps = BitcoinSuiteCommonNetworkModuleDeps &
    BitcoinSignDeps &
    BitcoinVerifyDeps &
    FetchBitcoinUtxoTransactionsDeps;

export type BitcoinSuiteNetworkModule = SuiteNetworkModule<BitcoinSuiteCommonNetworkModule>;

export const createBitcoinSuiteNetworkModule = (
    deps: BitcoinSuiteNetworkModuleDeps,
): BitcoinSuiteNetworkModule =>
    createNetworkModuleSuite(
        createBitcoinSuiteCommonNetworkModule(deps),
        supportedBitcoinNetworks,
        {
            signVerify: {
                Sign: createBitcoinSignComponent({ bitcoinSign: createBitcoinSign(deps) }),
                Verify: createBitcoinVerifyComponent({ bitcoinVerify: createBitcoinVerify(deps) }),
            },
            coinControlPicker: createCoinControlPicker({
                fetchBitcoinUtxoTransactions: createFetchBitcoinUtxoTransactions(deps),
            }),
        },
    );
