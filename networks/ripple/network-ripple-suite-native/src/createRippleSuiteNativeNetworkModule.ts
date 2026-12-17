import {
    type SuiteNativeNetworkModule,
    createNetworkModuleSuiteNative,
} from '@trezor/network-module-suite-native-types';
import {
    type RippleSuiteCommonNetworkModule,
    type RippleSuiteCommonNetworkModuleDeps,
    createRippleSuiteCommonNetworkModule,
} from '@trezor/network-ripple-suite-common';
import { supportedRippleNetworks } from '@trezor/network-ripple-types';

export type RippleSuiteNativeNetworkModuleDeps = RippleSuiteCommonNetworkModuleDeps;

export type RippleSuiteNativeNetworkModule =
    SuiteNativeNetworkModule<RippleSuiteCommonNetworkModule>;

export const createRippleSuiteNativeNetworkModule = (
    deps: RippleSuiteNativeNetworkModuleDeps,
): RippleSuiteNativeNetworkModule =>
    createNetworkModuleSuiteNative(
        createRippleSuiteCommonNetworkModule(deps),
        supportedRippleNetworks,
        {},
    );
