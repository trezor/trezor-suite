import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';
import {
    type StellarSuiteCommonNetworkModule,
    createStellarSuiteCommonNetworkModule,
} from '@trezor/network-stellar-suite-common';
import { supportedStellarNetworks } from '@trezor/network-stellar-types';

import { createStellarAssetActivation } from './assetActivation/createStellarAssetActivation';
import { createStellarAssetActivationHost } from './assetActivation/createStellarAssetActivationHost';
import { createStellarAssetActivationStore } from './assetActivation/createStellarAssetActivationStore';

export type StellarSuiteNetworkModule = SuiteNetworkModule<StellarSuiteCommonNetworkModule>;

export const createStellarSuiteNetworkModule = (): StellarSuiteNetworkModule => {
    const store = createStellarAssetActivationStore();

    return createNetworkModuleSuite(
        createStellarSuiteCommonNetworkModule(),
        supportedStellarNetworks,
        {
            Host: createStellarAssetActivationHost({ store }),
            assetActivation: createStellarAssetActivation({ store }),
        },
    );
};
