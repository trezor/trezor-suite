import {
    type BitcoinSignDeps,
    type BitcoinSuiteCommonNetworkModule,
    type BitcoinVerifyDeps,
    createBitcoinSign,
    createBitcoinSuiteCommonNetworkModule,
    createBitcoinVerify,
} from '@trezor/network-bitcoin-suite-common';
import { supportedBitcoinNetworks } from '@trezor/network-bitcoin-types';
import {
    type SuiteNetworkModule,
    createNetworkModuleSuite,
} from '@trezor/network-module-suite-types';

import { createBitcoinSignVerifyComponent } from './signVerify/createBitcoinSignVerifyComponent';

export type BitcoinSuiteNetworkModuleDeps = BitcoinSignDeps & BitcoinVerifyDeps;

export type BitcoinSuiteNetworkModule = SuiteNetworkModule<BitcoinSuiteCommonNetworkModule>;

export const createBitcoinSuiteNetworkModule = (
    deps: BitcoinSuiteNetworkModuleDeps,
): BitcoinSuiteNetworkModule =>
    createNetworkModuleSuite(createBitcoinSuiteCommonNetworkModule(), supportedBitcoinNetworks, {
        signVerify: {
            Component: createBitcoinSignVerifyComponent({
                bitcoinSign: createBitcoinSign(deps),
                bitcoinVerify: createBitcoinVerify(deps),
            }),
            title: 'TR_NAV_SIGN_VERIFY',
        },
    });
