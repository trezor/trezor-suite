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

import { createEthereumSignComponent } from './signVerify/createEthereumSignComponent';
import { createEthereumVerifyComponent } from './signVerify/createEthereumVerifyComponent';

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
                Sign: createEthereumSignComponent({ ethereumSign: createEthereumSign(deps) }),
                Verify: createEthereumVerifyComponent({
                    ethereumVerify: createEthereumVerify(deps),
                }),
            },
        },
    );
