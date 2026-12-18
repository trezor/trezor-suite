import type { GetCoinControlPicker, HasCoinControl } from '@trezor/network-module-suite-types';

import type { SuiteNetworkModuleRepositoryDep } from './SuiteNetworkModuleRepository';

export type GetCoinControlPickerDeps = SuiteNetworkModuleRepositoryDep;

export const createGetCoinControlPicker =
    (deps: GetCoinControlPickerDeps): GetCoinControlPicker =>
    networkSymbol =>
        deps.suiteNetworkModuleRepository.get(networkSymbol).coinControlPicker;

export type HasCoinControlDeps = SuiteNetworkModuleRepositoryDep;

export const createHasCoinControl =
    (deps: HasCoinControlDeps): HasCoinControl =>
    networkSymbol =>
        deps.suiteNetworkModuleRepository.get(networkSymbol).coinControlPicker !== null;
