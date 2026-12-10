import {
    type SuiteCommonNetworkModule,
    createNetworkModule,
} from '@trezor/network-module-suite-common-types';
import { rippleAssets } from '@trezor/network-ripple-assets';
import { supportedRippleNetworks } from '@trezor/network-ripple-types';

import { rippleValidator } from './addressValidator/rippleAddressValidator';
import { getAccountSyncInterval, getNetworkConfig } from './networkConfig';
import {
    type RippleSignTransactionDeps,
    createRippleSignTransaction,
} from './send/signRippleTransaction';

export type RippleSuiteCommonNetworkModuleDeps = RippleSignTransactionDeps;

export type RippleSuiteCommonNetworkModule = SuiteCommonNetworkModule;

export const createRippleSuiteCommonNetworkModule = (
    deps: RippleSuiteCommonNetworkModuleDeps,
): RippleSuiteCommonNetworkModule =>
    createNetworkModule(supportedRippleNetworks, {
        icon: rippleAssets,
        addressValidator: rippleValidator,
        getNetworkConfig,
        getAccountSyncInterval,
        signTransaction: createRippleSignTransaction(deps),
    });
