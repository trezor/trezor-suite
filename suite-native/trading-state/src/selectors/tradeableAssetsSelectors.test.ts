import type { CryptoId } from 'invity-api';

import { type NetworksRootState } from '@suite-common/networks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import {
    FeatureFlag,
    type FeatureFlagsRootState,
    featureFlagsInitialState,
} from '@suite-native/feature-flags';
import { getBuyCatalog, getExchangeCatalog, getWalletState } from '@suite-native/trading-fixtures';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { type TradingRootState } from '../reducers';
import { selectCatalogTradeableAssets } from './tradeableAssetsSelectors';

const supportedCoins: readonly NetworkSymbol[] = [
    asNetworkSymbol('btc'),
    asNetworkSymbol('eth'),
    asNetworkSymbol('base'),
];

describe('selectCatalogTradeableAssets', () => {
    let state: TradingRootState & FeatureFlagsRootState & NetworksRootState;

    beforeEach(() => {
        state = {
            networks: mockNetworksState(supportedCoins),
            wallet: getWalletState(),
            featureFlags: {
                ...featureFlagsInitialState,
                [FeatureFlag.AreDebugOnlyNetworksEnabled]: false,
                [FeatureFlag.AreExperimentalOnlyNetworksEnabled]: false,
            } as FeatureFlagsRootState['featureFlags'],
        };
    });

    it('should select the assets of the buy catalog', () => {
        const buyCatalogCryptoIds = getBuyCatalog().supportedCryptoCurrencies;

        expect(selectCatalogTradeableAssets(state, buyCatalogCryptoIds)).toEqual([
            expect.objectContaining({ cryptoId: 'bitcoin' }),
            expect.objectContaining({ cryptoId: 'ethereum' }),
            expect.objectContaining({
                cryptoId: 'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
            }),
            expect.objectContaining({
                cryptoId: 'base--0x0000000000000000000000000000000000000000',
            }),
        ]);
    });

    it('should select the assets of the exchange catalog', () => {
        const exchangeCatalogBuyCryptoIds = getExchangeCatalog().buyCryptoIds;

        expect(selectCatalogTradeableAssets(state, exchangeCatalogBuyCryptoIds)).toEqual([
            expect.objectContaining({ cryptoId: 'bitcoin' }),
            expect.objectContaining({ cryptoId: 'ethereum' }),
            expect.objectContaining({
                cryptoId: 'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
            }),
        ]);
    });

    it('should keep the result of each catalog stable when called for another catalog', () => {
        const buyCatalogCryptoIds = getBuyCatalog().supportedCryptoCurrencies;
        const exchangeCatalogBuyCryptoIds = getExchangeCatalog().buyCryptoIds;

        const buyAssets = selectCatalogTradeableAssets(state, buyCatalogCryptoIds);
        const exchangeAssets = selectCatalogTradeableAssets(state, exchangeCatalogBuyCryptoIds);

        expect(selectCatalogTradeableAssets(state, buyCatalogCryptoIds)).toBe(buyAssets);
        expect(selectCatalogTradeableAssets(state, exchangeCatalogBuyCryptoIds)).toBe(
            exchangeAssets,
        );
    });

    it('should be empty array when coins are not set', () => {
        state.wallet.trading.info.coins = undefined;

        expect(selectCatalogTradeableAssets(state, getExchangeCatalog().buyCryptoIds)).toEqual([]);
    });

    it('should be empty array before the catalog loads', () => {
        expect(selectCatalogTradeableAssets(state, undefined)).toEqual([]);
    });

    it('should filter out coins with invalid network symbols', () => {
        const catalogCryptoIds = new Set([
            'ethereum',
            'bitcoin',
            'invalid-crypto-id',
        ] as CryptoId[]);
        state.wallet.trading.info.coins = {
            ...state.wallet.trading.info.coins,
            'invalid-crypto-id': {
                symbol: 'invalid',
                name: 'Invalid Coin',
                coingeckoId: 'invalid',
                services: {
                    buy: true,
                    sell: true,
                    exchange: true,
                },
            },
        };

        expect(selectCatalogTradeableAssets(state, catalogCryptoIds)).toEqual([
            expect.objectContaining({ cryptoId: 'bitcoin' }),
            expect.objectContaining({ cryptoId: 'ethereum' }),
        ]);
    });
});
