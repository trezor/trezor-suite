import {
    type CardanoSignDeps,
    type CardanoSuiteCommonNetworkModule,
    createCardanoSign,
    createCardanoSuiteCommonNetworkModule,
} from '@trezor/network-cardano-suite-common';
import { supportedCardanoNetworks } from '@trezor/network-cardano-types';
import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';

import { createCardanoSignVerifyComponent } from './signVerify/createCardanoSignVerifyComponent';

export type CardanoSuiteNetworkModuleDeps = CardanoSignDeps;

export type CardanoSuiteNetworkModule = SuiteNetworkModule<CardanoSuiteCommonNetworkModule>;

export const createCardanoSuiteNetworkModule = (
    deps: CardanoSuiteNetworkModuleDeps,
): CardanoSuiteNetworkModule =>
    createNetworkModuleSuite(createCardanoSuiteCommonNetworkModule(), supportedCardanoNetworks, {
        signVerify: {
            Component: createCardanoSignVerifyComponent({
                cardanoSign: createCardanoSign(deps),
            }),
            title: 'TR_SIGN_MESSAGE',
        },
    });
