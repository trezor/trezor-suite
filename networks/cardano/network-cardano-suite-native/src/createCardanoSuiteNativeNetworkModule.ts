import {
    type CardanoSignDeps,
    type CardanoSuiteCommonNetworkModule,
    type CardanoSuiteCommonNetworkModuleDeps,
    createCardanoSign,
    createCardanoSuiteCommonNetworkModule,
} from '@trezor/network-cardano-suite-common';
import { supportedCardanoNetworks } from '@trezor/network-cardano-types';
import {
    type SuiteNativeNetworkModule,
    createNetworkModuleSuiteNative,
} from '@trezor/network-module-suite-native-types';

import { createCardanoSignComponent } from './signVerify/createCardanoSignComponent';

export type CardanoSuiteNativeNetworkModuleDeps = CardanoSuiteCommonNetworkModuleDeps &
    CardanoSignDeps;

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
                Sign: createCardanoSignComponent({
                    cardanoSign: createCardanoSign(deps),
                    signVerifyReporter: deps.signVerifyReporter,
                }),
            },
        },
    );
