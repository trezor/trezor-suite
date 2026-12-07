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

import { createEthereumSignComponent } from './signVerify/createEthereumSignComponent';
import { createEthereumVerifyComponent } from './signVerify/createEthereumVerifyComponent';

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
                Sign: createEthereumSignComponent({
                    ethereumSign: createEthereumSign(deps),
                    signVerifyReporter: deps.signVerifyReporter,
                }),
                Verify: createEthereumVerifyComponent({
                    ethereumVerify: createEthereumVerify(deps),
                    signVerifyReporter: deps.signVerifyReporter,
                }),
            },
        },
    );
