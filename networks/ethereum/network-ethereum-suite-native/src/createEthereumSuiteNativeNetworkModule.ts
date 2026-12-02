import {
    type EthereumSignDeps,
    type EthereumSuiteCommonNetworkModule,
    type EthereumSuiteCommonNetworkModuleDeps,
    type EthereumVerifyDeps,
    createEthereumSign,
    createEthereumSuiteCommonNetworkModule,
    createEthereumVerify,
} from '@trezor/network-ethereum-suite-common';
import { supportedEthereumNetworks } from '@trezor/network-ethereum-types';
import {
    type SuiteNativeNetworkModule,
    createNetworkModuleSuiteNative,
} from '@trezor/network-module-suite-native-types';

import { createEthereumSignVerifyComponent } from './signVerify/createEthereumSignVerifyComponent';

export type EthereumSuiteNativeNetworkModuleDeps = EthereumSuiteCommonNetworkModuleDeps &
    EthereumSignDeps &
    EthereumVerifyDeps;

export type EthereumSuiteNativeNetworkModule =
    SuiteNativeNetworkModule<EthereumSuiteCommonNetworkModule>;

export const createEthereumSuiteNativeNetworkModule = (
    deps: EthereumSuiteNativeNetworkModuleDeps,
): EthereumSuiteNativeNetworkModule =>
    createNetworkModuleSuiteNative(
        createEthereumSuiteCommonNetworkModule(deps),
        supportedEthereumNetworks,
        {
            signVerify: {
                Component: createEthereumSignVerifyComponent({
                    ethereumSign: createEthereumSign(deps),
                    ethereumVerify: createEthereumVerify(deps),
                }),
            },
        },
    );
