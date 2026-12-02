import { type SignVerifyReporterDep } from '@suite-common/sign-verify';
import {
    type EthereumSuiteCommonNetworkModule,
    type EthereumSuiteCommonNetworkModuleDeps,
    type SignEthereumMessageDeps,
    type VerifyEthereumMessageDeps,
    createEthereumSuiteCommonNetworkModule,
    createSignEthereumMessage,
    createVerifyEthereumMessage,
} from '@trezor/network-ethereum-suite-common';
import { supportedEthereumNetworks } from '@trezor/network-ethereum-types';
import {
    type SuiteNativeNetworkModule,
    createNetworkModuleSuiteNative,
} from '@trezor/network-module-suite-native-types';

import { createEthereumSign } from './signVerify/createEthereumSign';
import { createEthereumSignVerifyComponent } from './signVerify/createEthereumSignVerifyComponent';
import { createEthereumVerify } from './signVerify/createEthereumVerify';

export type EthereumSuiteNativeNetworkModuleDeps = EthereumSuiteCommonNetworkModuleDeps &
    SignEthereumMessageDeps &
    VerifyEthereumMessageDeps &
    SignVerifyReporterDep;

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
                    ethereumSign: createEthereumSign({
                        signEthereumMessage: createSignEthereumMessage(deps),
                        signVerifyReporter: deps.signVerifyReporter,
                    }),
                    ethereumVerify: createEthereumVerify({
                        verifyEthereumMessage: createVerifyEthereumMessage(deps),
                        signVerifyReporter: deps.signVerifyReporter,
                    }),
                }),
            },
        },
    );
