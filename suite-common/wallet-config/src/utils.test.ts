import { mockCustomEvmNetworkConfigParams } from '@trezor/network-ethereum-suite-common/mocks';

import { registerLegacyCustomEvmNetwork } from './customEvmNetworks';
import { type Network, asNetworkSymbol } from './networkTypes';
import {
    filterNetworksByName,
    getDisplaySymbol,
    getMainnets,
    getNetworkByEvmChainId,
    getNetworkOptional,
    getNetworks,
    getNetworksWithMevProtection,
    getNetworksWithNativeTokenReserve,
    getSupportedNetworks,
    getTestnets,
    isAccountBasedNetwork,
    isAccountOfNetwork,
    isNetworkSymbol,
    isNetworkUsingExternalBackend,
    isSingleAccountType,
    networksCollection,
    registerLegacyNetwork,
    unregisterLegacyNetwork,
} from './utils';

// The legacy configs carry plain literal symbols; the shared Network API takes branded ones.
const asNetwork = (network: { symbol: string }): Network =>
    ({ ...network, symbol: asNetworkSymbol(network.symbol) }) as Network;

const {
    btc: legacyBitcoin,
    eth: legacyEthereum,
    test: legacyTestnet,
    regtest: legacyRegtest,
    sol: legacySolana,
} = getNetworks();

const bitcoin = asNetwork(legacyBitcoin);
const ethereum = asNetwork(legacyEthereum);
const testnet = asNetwork(legacyTestnet);
const regtest = asNetwork(legacyRegtest);
const solana = asNetwork(legacySolana);

const mockNetworks = [bitcoin, ethereum, testnet, regtest];

describe(getMainnets.name, () => {
    it('returns non-testnet, non-debug-only networks when debug is false', () => {
        const result = getMainnets({
            allNetworks: mockNetworks,
        });
        expect(result).toEqual([bitcoin, ethereum]);
    });
});

describe(getTestnets.name, () => {
    it('returns testnet, non-debug-only networks when debug is false', () => {
        const result = getTestnets({
            useTestnetNetworks: true,
            allNetworks: mockNetworks,
        });
        expect(result).toEqual([testnet]);
    });

    it('includes all testnets when debug is true', () => {
        const result = getTestnets({
            debug: true,
            useTestnetNetworks: true,
            allNetworks: mockNetworks,
        });
        expect(result).toEqual([testnet, regtest]);
    });

    it('returns no testnets when testnet networks feature flag is disabled', () => {
        const result = getTestnets({
            allNetworks: mockNetworks,
        });
        expect(result).toEqual([]);
    });
});

describe(filterNetworksByName.name, () => {
    it.each(['', ' ', '\t'])('returns all networks for search query "%s"', searchQuery => {
        expect(filterNetworksByName(mockNetworks, searchQuery)).toEqual(mockNetworks);
    });

    it('returns networks with name containing the search query', () => {
        expect(filterNetworksByName(mockNetworks, 'bit')).toEqual([bitcoin, testnet, regtest]);
    });

    it('returns networks with symbol containing the search query', () => {
        expect(filterNetworksByName(mockNetworks, 'BTC')).toEqual([bitcoin]);
    });
});

describe(isAccountOfNetwork.name, () => {
    test.each(mockNetworks)('returns true for "normal" accountType for network %#', network =>
        expect(isAccountOfNetwork(network, 'normal')).toBe(true),
    );

    test.each(['coinjoin', 'taproot', 'segwit', 'legacy'])(
        'returns true for "%s" from accountTypes in bitcoin',
        accountType => expect(isAccountOfNetwork(bitcoin, accountType)).toBe(true),
    );

    it('returns false for non-existing accountType in bitcoin', () => {
        expect(isAccountOfNetwork(bitcoin, 'foobar')).toBe(false);
    });

    it('returns false for non-existing accountType in ethereum', () => {
        expect(isAccountOfNetwork(ethereum, 'segwit')).toBe(false);
    });
});

describe(isSingleAccountType.name, () => {
    it('returns true for solana root accountType', () => {
        expect(isSingleAccountType(solana, 'root')).toBe(true);
    });

    it.each(['normal', 'ledger'])('returns false for "%s" accountType in solana', accountType => {
        expect(isSingleAccountType(solana, accountType)).toBe(false);
    });

    it.each(['normal', 'taproot', 'segwit', 'legacy', 'coinjoin'])(
        'returns false for "%s" accountType in bitcoin',
        accountType => {
            expect(isSingleAccountType(bitcoin, accountType)).toBe(false);
        },
    );

    it('returns false for accountType unknown to the network', () => {
        expect(isSingleAccountType(ethereum, 'foobar')).toBe(false);
    });
});

describe('isAccountBasedNetwork', () => {
    it.each(['btc', 'ada'])('returns false for %s', symbol => {
        expect(isAccountBasedNetwork(asNetworkSymbol(symbol))).toBe(false);
    });

    it.each(['eth', 'sol', 'hype'])('returns true for %s', symbol => {
        expect(isAccountBasedNetwork(asNetworkSymbol(symbol))).toBe(true);
    });

    it('returns throw for unknown network type', () => {
        expect(() => isAccountBasedNetwork(asNetworkSymbol('unknown'))).toThrow();
    });
});

describe(isNetworkUsingExternalBackend.name, () => {
    it.each([
        'bsc',
        'pol',
        'op',
        'arb',
        'base',
        'rhc',
        'hype',
        'avax',
        'sol',
        'dsol',
        'arc',
        'tarc',
    ])('returns true for %s', symbol => {
        expect(isNetworkUsingExternalBackend(asNetworkSymbol(symbol))).toBe(true);
    });

    it.each(['btc', 'eth', 'trx', 'xlm', 'xrp', 'ada'])('returns false for %s', symbol => {
        expect(isNetworkUsingExternalBackend(asNetworkSymbol(symbol))).toBe(false);
    });
});

describe(getNetworksWithMevProtection.name, () => {
    it('returns string with all networks with MEV protection', () => {
        expect(getNetworksWithMevProtection()).toEqual(
            'Ethereum, BNB Smart Chain, Arbitrum One, Base, Robinhood Chain, Solana',
        );
    });
});

describe(getNetworksWithNativeTokenReserve.name, () => {
    it('returns string with all networks with native token reserve', () => {
        expect(getNetworksWithNativeTokenReserve()).toEqual(
            'Base, Optimism, Robinhood Chain, Solana',
        );
    });
});

describe(getDisplaySymbol.name, () => {
    it('returns an empty string for an empty symbol', () => {
        expect(getDisplaySymbol('')).toBe('');
    });

    it('returns the network display symbol for a native coin symbol', () => {
        expect(getDisplaySymbol('eth')).toBe('ETH');
    });

    it('returns the token symbol unchanged when it also has a contract address', () => {
        expect(getDisplaySymbol('USDC', '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')).toBe('USDC');
    });

    it('returns long token symbols whole', () => {
        expect(getDisplaySymbol('SUPERLONGTOKEN')).toBe('SUPERLONGTOKEN');
    });
});

describe('runtime networks', () => {
    const symbol = asNetworkSymbol('evm4242');
    const definition = { symbol, ...mockCustomEvmNetworkConfigParams() };

    afterEach(() => unregisterLegacyNetwork(symbol));

    it('shows a registered network to every registry reader, including earlier references', () => {
        const supportedNetworks = getSupportedNetworks();
        const collectionLength = networksCollection.length;

        registerLegacyCustomEvmNetwork(definition);

        expect(isNetworkSymbol(symbol)).toBe(true);
        expect(getNetworkOptional(symbol)?.name).toBe('Custom Chain');
        expect(getNetworkOptional(symbol)?.symbol).toBe(symbol);
        expect(getNetworkByEvmChainId(4242)?.symbol).toBe(symbol);
        expect(supportedNetworks).toContain(symbol);
        expect(networksCollection).toHaveLength(collectionLength + 1);
        expect(getMainnets().map(n => n.symbol)).toContain(symbol);
        expect(isNetworkUsingExternalBackend(symbol)).toBe(false);
        expect(isAccountBasedNetwork(symbol)).toBe(true);
    });

    it('replaces a network registered twice instead of duplicating it', () => {
        registerLegacyCustomEvmNetwork(definition);
        registerLegacyCustomEvmNetwork({ ...definition, name: 'Renamed' });

        expect(getSupportedNetworks().filter(s => s === symbol)).toHaveLength(1);
        expect(networksCollection.filter(n => n.symbol === symbol)).toHaveLength(1);
        expect(getNetworkOptional(symbol)?.name).toBe('Renamed');
    });

    it('forgets an unregistered network everywhere', () => {
        const collectionLength = networksCollection.length;

        registerLegacyCustomEvmNetwork(definition);
        unregisterLegacyNetwork(symbol);

        expect(isNetworkSymbol(symbol)).toBe(false);
        expect(getNetworkOptional(symbol)).toBeUndefined();
        expect(getSupportedNetworks()).not.toContain(symbol);
        expect(networksCollection).toHaveLength(collectionLength);
    });

    it('refuses to replace or remove a predefined network', () => {
        expect(() =>
            registerLegacyNetwork(ethereum.symbol, { ...legacyEthereum, ...ethereum }),
        ).toThrow('is predefined');
        expect(() => unregisterLegacyNetwork(ethereum.symbol)).toThrow('is predefined');
        expect(isNetworkSymbol(ethereum.symbol)).toBe(true);
    });
});
