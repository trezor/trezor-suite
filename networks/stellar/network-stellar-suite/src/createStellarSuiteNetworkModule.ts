import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';
import {
    type StellarSuiteCommonNetworkModule,
    createStellarSuiteCommonNetworkModule,
} from '@trezor/network-stellar-suite-common';
import { supportedStellarNetworks } from '@trezor/network-stellar-types';

import {
    type StellarAssetActivationDeps,
    createStellarAssetActivation,
} from './assetActivation/createStellarAssetActivation';
import { createStellarAssetActivationHost } from './assetActivation/createStellarAssetActivationHost';
import { createStellarAssetActivationStore } from './assetActivation/createStellarAssetActivationStore';

export type StellarSuiteNetworkModuleDeps = Omit<StellarAssetActivationDeps, 'store'>;

export type StellarSuiteNetworkModule = SuiteNetworkModule<StellarSuiteCommonNetworkModule>;

export const createStellarSuiteNetworkModule = (
    deps: StellarSuiteNetworkModuleDeps,
): StellarSuiteNetworkModule => {
    const store = createStellarAssetActivationStore();
    const assetActivation = createStellarAssetActivation({ ...deps, store });

    return createNetworkModuleSuite(
        createStellarSuiteCommonNetworkModule(),
        supportedStellarNetworks,
        {
            Host: createStellarAssetActivationHost({ store, assetActivation }),
            assetActivation,
        },
    );
};
