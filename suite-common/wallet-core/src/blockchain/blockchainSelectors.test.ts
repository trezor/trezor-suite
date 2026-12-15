import { type NetworksRootState } from '@suite-common/networks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { type BackendType } from '@suite-common/wallet-config';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { type BlockchainRootState, blockchainInitialState } from './blockchainReducer';
import { selectIsMevRelayAvailable, selectNetworksWithoutMevRelay } from './blockchainSelectors';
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
            settings: { ...initialWalletSettingsState, enabledNetworks },
        },
    };
};

describe('selectIsMevRelayAvailable', () => {
    it('returns true for the default backend', () => {
        expect(selectIsMevRelayAvailable(createState([]), eth)).toBe(true);
    });

    it('returns true for a custom Blockbook backend', () => {
        expect(selectIsMevRelayAvailable(createState([[eth, 'blockbook']]), eth)).toBe(true);
    });

    it.each([
        [eth, 'evm-rpc'],
        [sol, 'solana'],
    ] as const)('returns false for %s with a custom %s backend', (symbol, type) => {
        expect(selectIsMevRelayAvailable(createState([[symbol, type]]), symbol)).toBe(false);
    });
});

describe('selectNetworksWithoutMevRelay', () => {
    it('returns enabled MEV networks whose custom backend bypasses the relay', () => {
        const state = createState([
            [btc, 'electrum'],
            [eth, 'evm-rpc'],
            [sol, 'solana'],
        ]);

        expect(selectNetworksWithoutMevRelay(state)).toEqual([eth, sol]);
    });

    it('ignores disabled networks', () => {
        const state = createState([[eth, 'evm-rpc']], [btc]);

        expect(selectNetworksWithoutMevRelay(state)).toEqual([]);
    });
});
