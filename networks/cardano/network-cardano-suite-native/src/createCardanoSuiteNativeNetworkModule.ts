import {
    type CardanoSuiteCommonNetworkModule,
    type CardanoSuiteCommonNetworkModuleDeps,
    type SignCardanoMessageDeps,
    createCardanoSign,
    createCardanoSuiteCommonNetworkModule,
    createSignCardanoMessage,
} from '@trezor/network-cardano-suite-common';
import { supportedCardanoNetworks } from '@trezor/network-cardano-types';
import { type SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import {
    type SuiteNativeNetworkModule,
    createNetworkModuleSuiteNative,
} from '@trezor/network-module-suite-native-types';

import { createCardanoSignVerifyComponent } from './signVerify/createCardanoSignVerifyComponent';

export type CardanoSuiteNativeNetworkModuleDeps = CardanoSuiteCommonNetworkModuleDeps &
    SignCardanoMessageDeps &
    SignVerifyReporterDep;

export type CardanoSuiteNativeNetworkModule =
    SuiteNativeNetworkModule<CardanoSuiteCommonNetworkModule>;

export const createCardanoSuiteNativeNetworkModule = (
    deps: CardanoSuiteNativeNetworkModuleDeps,
): CardanoSuiteNativeNetworkModule =>
    createNetworkModuleSuiteNative(
        createCardanoSuiteCommonNetworkModule(deps),
        supportedCardanoNetworks,
        {
            signVerify: {
                Component: createCardanoSignVerifyComponent({
                    cardanoSign: createCardanoSign({
                        signCardanoMessage: createSignCardanoMessage(deps),
                        signVerifyReporter: deps.signVerifyReporter,
                    }),
                }),
            },
        },
    );
