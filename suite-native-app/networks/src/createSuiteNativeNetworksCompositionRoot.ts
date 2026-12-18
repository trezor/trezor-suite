import type { AnalyticsDep } from '@suite-common/analytics';
import {
    type NetworksServices,
    createNetworkModuleRepository,
    createNetworksCompositionRoot,
} from '@suite-common/networks';
import {
    type NetworkSuiteCommonModuleApiDeps,
    createNetworkSuiteCommonModuleApi,
} from '@suite-common/networks-composition-root';
import { createSignVerifyReporter } from '@suite-common/sign-verify';
import type { GetTrezorConnectPrivilegedDep } from '@trezor/connect';
import { createBitcoinSuiteNativeNetworkModule } from '@trezor/network-bitcoin-suite-native';
import { createCardanoSuiteNativeNetworkModule } from '@trezor/network-cardano-suite-native';
import { createEthereumSuiteNativeNetworkModule } from '@trezor/network-ethereum-suite-native';
import type {
    GetCoinControlPicker,
    GetSignVerify,
    HasCoinControl,
    NetworkSuiteNativeModuleApi,
    SuiteNativeNetworkModule,
} from '@trezor/network-module-suite-native-types';
import { createRippleSuiteNativeNetworkModule } from '@trezor/network-ripple-suite-native';
import { createSolanaSuiteNativeNetworkModule } from '@trezor/network-solana-suite-native';
import { createStellarSuiteNativeNetworkModule } from '@trezor/network-stellar-suite-native';
import { createTronSuiteNativeNetworkModule } from '@trezor/network-tron-suite-native';

import { createSuiteNativeNetworkModuleRepository } from './SuiteNativeNetworkModuleRepository';
import { createGetCoinControlPicker, createHasCoinControl } from './createGetCoinControl';
import { createGetSignVerify } from './createGetSignVerify';

export type SuiteNativeNetworksCompositionRootDeps = Omit<
    NetworkSuiteCommonModuleApiDeps,
    'getTrezorConnect'
> &
    GetTrezorConnectPrivilegedDep &
    AnalyticsDep;

export type SuiteNativeNetworksCompositionRoot = {
    networks: NetworksServices;
    getCoinControlPicker: GetCoinControlPicker;
    getSignVerify: GetSignVerify;
    hasCoinControl: HasCoinControl;
};

export const createSuiteNativeNetworksCompositionRoot = (
    deps: SuiteNativeNetworksCompositionRootDeps,
): SuiteNativeNetworksCompositionRoot => {
    const networkModuleDeps: NetworkSuiteNativeModuleApi = {
        ...createNetworkSuiteCommonModuleApi(deps),
        getTrezorConnect: deps.getTrezorConnect,
        signVerifyReporter: createSignVerifyReporter({
            analytics: deps.analytics,
            dispatch: deps.dispatch,
        }),
    };
    const suiteNativeNetworkModules: SuiteNativeNetworkModule[] = [
        createBitcoinSuiteNativeNetworkModule(networkModuleDeps),
        createEthereumSuiteNativeNetworkModule(networkModuleDeps),
        createRippleSuiteNativeNetworkModule(networkModuleDeps),
        createCardanoSuiteNativeNetworkModule(networkModuleDeps),
        createSolanaSuiteNativeNetworkModule(networkModuleDeps),
        createStellarSuiteNativeNetworkModule(networkModuleDeps),
        createTronSuiteNativeNetworkModule(networkModuleDeps),
    ];
    const networkModuleRepository = createNetworkModuleRepository({
        networkModules: suiteNativeNetworkModules.map(networkModule => networkModule.getCommon()),
    });
    const suiteNativeNetworkModuleRepository = createSuiteNativeNetworkModuleRepository({
        suiteNativeNetworkModules,
    });

    return {
        networks: createNetworksCompositionRoot({
            networkModuleRepository,
            dispatch: deps.dispatch,
        }),
        getCoinControlPicker: createGetCoinControlPicker({ suiteNativeNetworkModuleRepository }),
        getSignVerify: createGetSignVerify({ suiteNativeNetworkModuleRepository }),
        hasCoinControl: createHasCoinControl({ suiteNativeNetworkModuleRepository }),
    };
};
