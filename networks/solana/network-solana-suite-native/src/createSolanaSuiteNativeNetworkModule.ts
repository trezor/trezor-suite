import {
    type SuiteNativeNetworkModule,
    createNetworkModuleSuiteNative,
} from '@trezor/network-module-suite-native-types';
import {
    type SolanaSuiteCommonNetworkModule,
    type SolanaSuiteCommonNetworkModuleDeps,
    createSolanaSuiteCommonNetworkModule,
} from '@trezor/network-solana-suite-common';
import { supportedSolanaNetworks } from '@trezor/network-solana-types';

export type SolanaSuiteNativeNetworkModuleDeps = SolanaSuiteCommonNetworkModuleDeps;

export type SolanaSuiteNativeNetworkModule =
    SuiteNativeNetworkModule<SolanaSuiteCommonNetworkModule>;

export const createSolanaSuiteNativeNetworkModule = (
    deps: SolanaSuiteNativeNetworkModuleDeps,
): SolanaSuiteNativeNetworkModule =>
    createNetworkModuleSuiteNative(
        createSolanaSuiteCommonNetworkModule(deps),
        supportedSolanaNetworks,
        {},
    );
