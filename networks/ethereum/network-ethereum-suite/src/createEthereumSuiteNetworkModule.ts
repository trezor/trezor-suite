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
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';

import { createEthereumSignVerifyComponent } from './signVerify/createEthereumSignVerifyComponent';

export type EthereumSuiteNetworkModuleDeps = EthereumSuiteCommonNetworkModuleDeps &
    EthereumSignDeps &
    EthereumVerifyDeps;

export type EthereumSuiteNetworkModule = SuiteNetworkModule<EthereumSuiteCommonNetworkModule>;

export const createEthereumSuiteNetworkModule = (
    deps: EthereumSuiteNetworkModuleDeps,
): EthereumSuiteNetworkModule =>
    createNetworkModuleSuite(
        createEthereumSuiteCommonNetworkModule(deps),
        supportedEthereumNetworks,
        {
            signVerify: {
                Component: createEthereumSignVerifyComponent({
                    ethereumSign: createEthereumSign(deps),
                    ethereumVerify: createEthereumVerify(deps),
                }),
                title: 'TR_NAV_SIGN_VERIFY',
            },
        },
    );
