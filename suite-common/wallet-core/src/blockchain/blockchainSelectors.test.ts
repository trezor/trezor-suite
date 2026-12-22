import { type NetworksRootState } from '@suite-common/networks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { type BackendType } from '@suite-common/wallet-config';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { type BlockchainRootState, blockchainInitialState } from './blockchainReducer';
import {
    selectIsMevRelayAvailable,
    selectIsPushMevProtected,
    selectNetworksWithoutMevRelay,
} from './blockchainSelectors';
import {
    type WalletSettingsRootState,
    initialWalletSettingsState,
} from '../settings/walletSettingsReducer';

type State = BlockchainRootState & NetworksRootState & WalletSettingsRootState;

const btc = asNetworkSymbol('btc');
const eth = asNetworkSymbol('eth');
const sol = asNetworkSymbol('sol');

const createState = (
    customBackends: [NetworkSymbol, BackendType][],
    enabledNetworks: NetworkSymbol[] = [btc, eth, sol],
    mevProtection = true,
): State => {
    const blockchain = { ...blockchainInitialState };
    customBackends.forEach(([symbol, type]) => {
        blockchain[symbol] = {
            ...blockchainInitialState[symbol]!,
            backends: { selected: type, urls: { [type]: ['https://custom.example'] } },
        };
    });

    return {
        networks: mockNetworksState([btc, eth, sol]),
        wallet: {
            blockchain,
            settings: { ...initialWalletSettingsState, enabledNetworks, mevProtection },
        },
    };
};

describe('selectIsMevRelayAvailable', () => {
    it('returns true for the default backend', () => {
        expect(selectIsMevRelayAvailable(createState([]), eth)).toBe(true);
    });

    it.each([
        [eth, 'blockbook'],
        [eth, 'evm-rpc'],
        [sol, 'solana'],
    ] as const)('returns false for %s with a custom %s backend', (symbol, type) => {
        expect(selectIsMevRelayAvailable(createState([[symbol, type]]), symbol)).toBe(false);
    });
});

describe('selectNetworksWithoutMevRelay', () => {
    it('returns enabled MEV networks with a custom backend', () => {
        const state = createState([
            [btc, 'electrum'],
            [eth, 'blockbook'],
            [sol, 'solana'],
        ]);

        expect(selectNetworksWithoutMevRelay(state)).toEqual([eth, sol]);
    });

    it('ignores disabled networks', () => {
        const state = createState([[eth, 'evm-rpc']], [btc]);

        expect(selectNetworksWithoutMevRelay(state)).toEqual([]);
    });
});

describe('selectIsPushMevProtected', () => {
    it('returns true when MEV protection is on and the backend reaches the relay', () => {
        expect(selectIsPushMevProtected(createState([]), eth, true)).toBe(true);
    });

    it('returns false when the feature flag is off', () => {
        expect(selectIsPushMevProtected(createState([]), eth, false)).toBe(false);
    });

    it('returns false when the setting is off', () => {
        expect(selectIsPushMevProtected(createState([], undefined, false), eth, true)).toBe(false);
    });

    it('returns false for a network without MEV protection', () => {
        expect(selectIsPushMevProtected(createState([]), btc, true)).toBe(false);
    });

    it('returns false with a custom backend', () => {
        expect(selectIsPushMevProtected(createState([[eth, 'evm-rpc']]), eth, true)).toBe(false);
    });
});
