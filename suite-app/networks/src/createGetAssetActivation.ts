import type { GetAssetActivation } from '@trezor/network-module-suite-types';

import type { SuiteNetworkModuleRepositoryDep } from './SuiteNetworkModuleRepository';

export type GetAssetActivationDeps = SuiteNetworkModuleRepositoryDep;

export const createGetAssetActivation =
    (deps: GetAssetActivationDeps): GetAssetActivation =>
    networkSymbol =>
        deps.suiteNetworkModuleRepository.get(networkSymbol).assetActivation;
