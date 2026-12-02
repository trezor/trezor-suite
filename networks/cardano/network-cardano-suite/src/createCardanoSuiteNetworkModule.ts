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
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';

import { createCardanoSignVerifyComponent } from './signVerify/createCardanoSignVerifyComponent';

export type CardanoSuiteNetworkModuleDeps = CardanoSuiteCommonNetworkModuleDeps &
    SignCardanoMessageDeps &
    SignVerifyReporterDep;

export type CardanoSuiteNetworkModule = SuiteNetworkModule<CardanoSuiteCommonNetworkModule>;

export const createCardanoSuiteNetworkModule = (
    deps: CardanoSuiteNetworkModuleDeps,
): CardanoSuiteNetworkModule => {
    const signCardanoMessage = createSignCardanoMessage(deps);

    return createNetworkModuleSuite(
        createCardanoSuiteCommonNetworkModule(deps),
        supportedCardanoNetworks,
        {
            signVerify: {
                Component: createCardanoSignVerifyComponent({
                    cardanoSign: createCardanoSign({
                        signCardanoMessage,
                        signVerifyReporter: deps.signVerifyReporter,
                    }),
                }),
                title: 'TR_SIGN_MESSAGE',
            },
        },
    );
};
