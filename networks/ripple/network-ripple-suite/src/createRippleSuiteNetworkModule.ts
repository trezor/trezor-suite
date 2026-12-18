import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';
import {
    type RippleSuiteCommonNetworkModule,
    type RippleSuiteCommonNetworkModuleDeps,
    createRippleSuiteCommonNetworkModule,
} from '@trezor/network-ripple-suite-common';
import { supportedRippleNetworks } from '@trezor/network-ripple-types';

export type RippleSuiteNetworkModuleDeps = RippleSuiteCommonNetworkModuleDeps;

export type RippleSuiteNetworkModule = SuiteNetworkModule<RippleSuiteCommonNetworkModule>;

export const createRippleSuiteNetworkModule = (
    deps: RippleSuiteNetworkModuleDeps,
): RippleSuiteNetworkModule =>
    createNetworkModuleSuite(
        createRippleSuiteCommonNetworkModule(deps),
        supportedRippleNetworks,
        {},
    );
