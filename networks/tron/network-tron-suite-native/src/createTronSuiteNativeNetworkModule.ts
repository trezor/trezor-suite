import {
    type SuiteNativeNetworkModule,
    createNetworkModuleSuiteNative,
} from '@trezor/network-module-suite-native-types';
import {
    type TronSuiteCommonNetworkModule,
    type TronSuiteCommonNetworkModuleDeps,
    createTronSuiteCommonNetworkModule,
} from '@trezor/network-tron-suite-common';
import { supportedTronNetworks } from '@trezor/network-tron-types';

export type TronSuiteNativeNetworkModuleDeps = TronSuiteCommonNetworkModuleDeps;

export type TronSuiteNativeNetworkModule = SuiteNativeNetworkModule<TronSuiteCommonNetworkModule>;

export const createTronSuiteNativeNetworkModule = (
    deps: TronSuiteNativeNetworkModuleDeps,
): TronSuiteNativeNetworkModule =>
    createNetworkModuleSuiteNative(
        createTronSuiteCommonNetworkModule(deps),
        supportedTronNetworks,
        {},
    );
