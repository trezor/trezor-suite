import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';
import {
    type SolanaSuiteCommonNetworkModule,
    type SolanaSuiteCommonNetworkModuleDeps,
    createSolanaSuiteCommonNetworkModule,
} from '@trezor/network-solana-suite-common';
import { supportedSolanaNetworks } from '@trezor/network-solana-types';

export type SolanaSuiteNetworkModuleDeps = SolanaSuiteCommonNetworkModuleDeps;

export type SolanaSuiteNetworkModule = SuiteNetworkModule<SolanaSuiteCommonNetworkModule>;

export const createSolanaSuiteNetworkModule = (
    deps: SolanaSuiteNetworkModuleDeps,
): SolanaSuiteNetworkModule =>
    createNetworkModuleSuite(
        createSolanaSuiteCommonNetworkModule(deps),
        supportedSolanaNetworks,
        {},
    );
