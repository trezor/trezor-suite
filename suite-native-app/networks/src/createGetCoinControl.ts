import type {
    GetCoinControlPicker,
    HasCoinControl,
} from '@trezor/network-module-suite-native-types';

import type { SuiteNativeNetworkModuleRepositoryDep } from './SuiteNativeNetworkModuleRepository';

export type GetCoinControlPickerDeps = SuiteNativeNetworkModuleRepositoryDep;

export const createGetCoinControlPicker =
    (deps: GetCoinControlPickerDeps): GetCoinControlPicker =>
    networkSymbol =>
        deps.suiteNativeNetworkModuleRepository.get(networkSymbol).coinControlPicker;

export type HasCoinControlDeps = SuiteNativeNetworkModuleRepositoryDep;

export const createHasCoinControl =
    (deps: HasCoinControlDeps): HasCoinControl =>
    networkSymbol =>
        deps.suiteNativeNetworkModuleRepository.get(networkSymbol).coinControlPicker !== null;
