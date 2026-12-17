import {
    type BitcoinSignDeps,
    type BitcoinSuiteCommonNetworkModule,
    type BitcoinSuiteCommonNetworkModuleDeps,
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

import { CoinControlPicker } from './send/coinControl/CoinControlPicker';
import { createBitcoinSignComponent } from './signVerify/createBitcoinSignComponent';
import { createBitcoinVerifyComponent } from './signVerify/createBitcoinVerifyComponent';

export type BitcoinSuiteNetworkModuleDeps = BitcoinSuiteCommonNetworkModuleDeps &
    BitcoinSignDeps &
    BitcoinVerifyDeps;

export type BitcoinSuiteNetworkModule = SuiteNetworkModule<BitcoinSuiteCommonNetworkModule>;

export const createBitcoinSuiteNetworkModule = (
    deps: BitcoinSuiteNetworkModuleDeps,
): BitcoinSuiteNetworkModule =>
    createNetworkModuleSuite(
        createBitcoinSuiteCommonNetworkModule(deps),
        supportedBitcoinNetworks,
        {
            signVerify: {
                Sign: createBitcoinSignComponent({ bitcoinSign: createBitcoinSign(deps) }),
                Verify: createBitcoinVerifyComponent({ bitcoinVerify: createBitcoinVerify(deps) }),
            },
            coinControlPicker: CoinControlPicker,
        },
    );
