import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';
import {
    type TronSuiteCommonNetworkModule,
    type TronSuiteCommonNetworkModuleDeps,
    createTronSuiteCommonNetworkModule,
} from '@trezor/network-tron-suite-common';
import { supportedTronNetworks } from '@trezor/network-tron-types';

export type TronSuiteNetworkModuleDeps = TronSuiteCommonNetworkModuleDeps;

export type TronSuiteNetworkModule = SuiteNetworkModule<TronSuiteCommonNetworkModule>;

export const createTronSuiteNetworkModule = (
    deps: TronSuiteNetworkModuleDeps,
): TronSuiteNetworkModule =>
    createNetworkModuleSuite(createTronSuiteCommonNetworkModule(deps), supportedTronNetworks, {});
