import {
    type BitcoinSuiteCommonNetworkModule,
    type BitcoinSuiteCommonNetworkModuleDeps,
    type SignBitcoinMessageDeps,
    type VerifyBitcoinMessageDeps,
    createBitcoinSign,
    createBitcoinSuiteCommonNetworkModule,
    createBitcoinVerify,
    createSignBitcoinMessage,
    createVerifyBitcoinMessage,
} from '@trezor/network-bitcoin-suite-common';
import { supportedBitcoinNetworks } from '@trezor/network-bitcoin-types';
import { type SignVerifyReporterDep } from '@trezor/network-module-suite-common-types';
import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';

import { createBitcoinSignVerifyComponent } from './signVerify/createBitcoinSignVerifyComponent';

export type BitcoinSuiteNetworkModuleDeps = BitcoinSuiteCommonNetworkModuleDeps &
    SignBitcoinMessageDeps &
    VerifyBitcoinMessageDeps &
    SignVerifyReporterDep;

export type BitcoinSuiteNetworkModule = SuiteNetworkModule<BitcoinSuiteCommonNetworkModule>;

export const createBitcoinSuiteNetworkModule = (
    deps: BitcoinSuiteNetworkModuleDeps,
): BitcoinSuiteNetworkModule => {
    const signBitcoinMessage = createSignBitcoinMessage(deps);
    const verifyBitcoinMessage = createVerifyBitcoinMessage(deps);

    return createNetworkModuleSuite(
        createBitcoinSuiteCommonNetworkModule(deps),
        supportedBitcoinNetworks,
        {
            signVerify: {
                Component: createBitcoinSignVerifyComponent({
                    bitcoinSign: createBitcoinSign({
                        signBitcoinMessage,
                        signVerifyReporter: deps.signVerifyReporter,
                    }),
                    bitcoinVerify: createBitcoinVerify({
                        verifyBitcoinMessage,
                        signVerifyReporter: deps.signVerifyReporter,
                    }),
                }),
                title: 'TR_NAV_SIGN_VERIFY',
            },
        },
    );
};
