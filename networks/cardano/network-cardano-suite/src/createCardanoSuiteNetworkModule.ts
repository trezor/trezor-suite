import {
    type CardanoSignDeps,
    type CardanoSuiteCommonNetworkModule,
    type CardanoSuiteCommonNetworkModuleDeps,
    createCardanoSign,
    createCardanoSuiteCommonNetworkModule,
} from '@trezor/network-cardano-suite-common';
import { supportedCardanoNetworks } from '@trezor/network-cardano-types';
import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';

import { createCardanoSignComponent } from './signVerify/createCardanoSignComponent';

export type CardanoSuiteNetworkModuleDeps = CardanoSuiteCommonNetworkModuleDeps & CardanoSignDeps;

export type CardanoSuiteNetworkModule = SuiteNetworkModule<CardanoSuiteCommonNetworkModule>;

export const createCardanoSuiteNetworkModule = (
    deps: CardanoSuiteNetworkModuleDeps,
): CardanoSuiteNetworkModule =>
    createNetworkModuleSuite(
        createCardanoSuiteCommonNetworkModule(deps),
        supportedCardanoNetworks,
        {
            signVerify: {
                Sign: createCardanoSignComponent({ cardanoSign: createCardanoSign(deps) }),
            },
        },
    );
