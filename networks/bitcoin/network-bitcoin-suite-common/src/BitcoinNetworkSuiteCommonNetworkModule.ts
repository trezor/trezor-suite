import { bitcoinAssets } from '@trezor/network-bitcoin-assets';
import { supportedBitcoinNetworks } from '@trezor/network-bitcoin-types';
import {
    type SuiteCommonNetworkModule,
    createNetworkModule,
} from '@trezor/network-module-suite-common-types';

import { bitcoinValidator } from './addressValidator/bitcoinAddressValidator';
import { getAccountSyncInterval, getNetworkConfig } from './networkConfig';
import { enhanceBitcoinPrecomposedTransaction } from './send/enhanceBitcoinPrecomposedTransaction';
import {
    type BitcoinSignTransactionDeps,
    createBitcoinSignTransaction,
} from './send/signBitcoinTransaction';

export type BitcoinSuiteCommonNetworkModuleDeps = BitcoinSignTransactionDeps;

export type BitcoinSuiteCommonNetworkModule = SuiteCommonNetworkModule;

export const createBitcoinSuiteCommonNetworkModule = (
    deps: BitcoinSuiteCommonNetworkModuleDeps,
): BitcoinSuiteCommonNetworkModule =>
    createNetworkModule(supportedBitcoinNetworks, {
        icon: bitcoinAssets,
        addressValidator: bitcoinValidator,
        getNetworkConfig,
        getAccountSyncInterval,
        enhancePrecomposedTransaction: enhanceBitcoinPrecomposedTransaction,
        signTransaction: createBitcoinSignTransaction(deps),
    });
