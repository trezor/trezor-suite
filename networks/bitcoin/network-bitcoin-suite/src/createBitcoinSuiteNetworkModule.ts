import { type SignVerifyReporterDep } from '@suite-common/sign-verify';
import {
    type BitcoinSuiteCommonNetworkModule,
    type BitcoinSuiteCommonNetworkModuleDeps,
    type SignBitcoinMessageDeps,
    type VerifyBitcoinMessageDeps,
    createBitcoinSuiteCommonNetworkModule,
    createSignBitcoinMessage,
    createVerifyBitcoinMessage,
} from '@trezor/network-bitcoin-suite-common';
import { supportedBitcoinNetworks } from '@trezor/network-bitcoin-types';
import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';

import { createBitcoinSign } from './signVerify/createBitcoinSign';
import { createBitcoinSignVerifyComponent } from './signVerify/createBitcoinSignVerifyComponent';
import { createBitcoinVerify } from './signVerify/createBitcoinVerify';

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
