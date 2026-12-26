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
import { createBitcoinSuiteNetworkModule } from '@trezor/network-bitcoin-suite';
import { createCardanoSuiteNetworkModule } from '@trezor/network-cardano-suite';
import { createEthereumSuiteNetworkModule } from '@trezor/network-ethereum-suite';
import type {
    GetCoinControlPicker,
    GetSignVerify,
    HasCoinControl,
    NetworkSuiteModuleApi,
    SuiteNetworkModule,
} from '@trezor/network-module-suite-types';
import { createRippleSuiteNetworkModule } from '@trezor/network-ripple-suite';
import { createSolanaSuiteNetworkModule } from '@trezor/network-solana-suite';
import { createStellarSuiteNetworkModule } from '@trezor/network-stellar-suite';
import { createTronSuiteNetworkModule } from '@trezor/network-tron-suite';

import { createSuiteNetworkModuleRepository } from './SuiteNetworkModuleRepository';
import { createGetCoinControlPicker, createHasCoinControl } from './createGetCoinControl';
import { createGetSignVerify } from './createGetSignVerify';

export type SuiteNetworksCompositionRootDeps = Omit<
    NetworkSuiteCommonModuleApiDeps,
    'getTrezorConnect'
> &
    GetTrezorConnectPrivilegedDep &
    AnalyticsDep;

export type SuiteNetworksCompositionRoot = {
    networks: NetworksServices;
    getCoinControlPicker: GetCoinControlPicker;
    getSignVerify: GetSignVerify;
    hasCoinControl: HasCoinControl;
};

export const createSuiteNetworksCompositionRoot = (
    deps: SuiteNetworksCompositionRootDeps,
): SuiteNetworksCompositionRoot => {
    const networkModuleDeps: NetworkSuiteModuleApi = {
        ...createNetworkSuiteCommonModuleApi(deps),
        getTrezorConnect: deps.getTrezorConnect,
        signVerifyReporter: createSignVerifyReporter({
            analytics: deps.analytics,
            dispatch: deps.dispatch,
        }),
    };
    const suiteNetworkModules: SuiteNetworkModule[] = [
        createBitcoinSuiteNetworkModule(networkModuleDeps),
        createEthereumSuiteNetworkModule(networkModuleDeps),
        createRippleSuiteNetworkModule(networkModuleDeps),
        createCardanoSuiteNetworkModule(networkModuleDeps),
        createSolanaSuiteNetworkModule(networkModuleDeps),
        createStellarSuiteNetworkModule(networkModuleDeps),
        createTronSuiteNetworkModule(networkModuleDeps),
    ];
    const networkModuleRepository = createNetworkModuleRepository({
        networkModules: suiteNetworkModules.map(networkModule => networkModule.getCommon()),
    });
    const suiteNetworkModuleRepository = createSuiteNetworkModuleRepository({
        suiteNetworkModules,
    });

    return {
        networks: createNetworksCompositionRoot({
            networkModuleRepository,
            dispatch: deps.dispatch,
        }),
        getCoinControlPicker: createGetCoinControlPicker({ suiteNetworkModuleRepository }),
        getSignVerify: createGetSignVerify({ suiteNetworkModuleRepository }),
        hasCoinControl: createHasCoinControl({ suiteNetworkModuleRepository }),
    };
};
