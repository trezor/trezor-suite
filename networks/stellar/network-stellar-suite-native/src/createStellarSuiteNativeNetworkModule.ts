import {
    type SuiteNativeNetworkModule,
    createNetworkModuleSuiteNative,
} from '@trezor/network-module-suite-native-types';
import {
    type StellarSuiteCommonNetworkModule,
    type StellarSuiteCommonNetworkModuleDeps,
    createStellarSuiteCommonNetworkModule,
} from '@trezor/network-stellar-suite-common';
import { supportedStellarNetworks } from '@trezor/network-stellar-types';

export type StellarSuiteNativeNetworkModuleDeps = StellarSuiteCommonNetworkModuleDeps;

export type StellarSuiteNativeNetworkModule =
    SuiteNativeNetworkModule<StellarSuiteCommonNetworkModule>;

export const createStellarSuiteNativeNetworkModule = (
    deps: StellarSuiteNativeNetworkModuleDeps,
): StellarSuiteNativeNetworkModule =>
    createNetworkModuleSuiteNative(
        createStellarSuiteCommonNetworkModule(deps),
        supportedStellarNetworks,
        {},
    );
