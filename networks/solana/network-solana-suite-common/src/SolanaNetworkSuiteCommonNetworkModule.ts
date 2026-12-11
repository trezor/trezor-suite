import {
    type SuiteCommonNetworkModule,
    createNetworkModule,
} from '@trezor/network-module-suite-common-types';
import { solanaAssets } from '@trezor/network-solana-assets';
import { supportedSolanaNetworks } from '@trezor/network-solana-types';

import { solanaValidator } from './addressValidator/solanaAddressValidator';
import { getAccountSyncInterval, getNetworkConfig } from './networkConfig';
import {
    type SolanaEnhancePrecomposedTransactionDeps,
    createSolanaEnhancePrecomposedTransaction,
} from './send/enhanceSolanaPrecomposedTransaction';
import {
    type SolanaSignTransactionDeps,
    createSolanaSignTransaction,
} from './send/signSolanaTransaction';

export type SolanaSuiteCommonNetworkModuleDeps = SolanaSignTransactionDeps &
    SolanaEnhancePrecomposedTransactionDeps;

export type SolanaSuiteCommonNetworkModule = SuiteCommonNetworkModule;

export const createSolanaSuiteCommonNetworkModule = (
    deps: SolanaSuiteCommonNetworkModuleDeps,
): SolanaSuiteCommonNetworkModule =>
    createNetworkModule(supportedSolanaNetworks, {
        icon: solanaAssets,
        addressValidator: solanaValidator,
        getNetworkConfig,
        getAccountSyncInterval,
        enhancePrecomposedTransaction: createSolanaEnhancePrecomposedTransaction(deps),
        signTransaction: createSolanaSignTransaction(deps),
    });
