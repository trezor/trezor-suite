import {
    type SuiteCommonNetworkModule,
    createNetworkModule,
} from '@trezor/network-module-suite-common-types';
import { tronAssets } from '@trezor/network-tron-assets';
import { supportedTronNetworks } from '@trezor/network-tron-types';

import { tronValidator } from './addressValidator/tronAddressValidator';
import { getAccountSyncInterval, getNetworkConfig } from './networkConfig';
import {
    type TronSignTransactionDeps,
    createTronSignTransaction,
} from './send/signTronTransaction';

export type TronSuiteCommonNetworkModuleDeps = TronSignTransactionDeps;

export type TronSuiteCommonNetworkModule = SuiteCommonNetworkModule;

export const createTronSuiteCommonNetworkModule = (
    deps: TronSuiteCommonNetworkModuleDeps,
): TronSuiteCommonNetworkModule =>
    createNetworkModule(supportedTronNetworks, {
        icon: tronAssets,
        addressValidator: tronValidator,
        getNetworkConfig,
        getAccountSyncInterval,
        signTransaction: createTronSignTransaction(deps),
    });
