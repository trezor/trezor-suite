import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';
import {
    type StellarSuiteCommonNetworkModule,
    type StellarSuiteCommonNetworkModuleDeps,
    createStellarSuiteCommonNetworkModule,
} from '@trezor/network-stellar-suite-common';
import { supportedStellarNetworks } from '@trezor/network-stellar-types';

export type StellarSuiteNetworkModuleDeps = StellarSuiteCommonNetworkModuleDeps;

export type StellarSuiteNetworkModule = SuiteNetworkModule<StellarSuiteCommonNetworkModule>;

export const createStellarSuiteNetworkModule = (
    deps: StellarSuiteNetworkModuleDeps,
): StellarSuiteNetworkModule =>
    createNetworkModuleSuite(
        createStellarSuiteCommonNetworkModule(deps),
        supportedStellarNetworks,
        {},
    );
