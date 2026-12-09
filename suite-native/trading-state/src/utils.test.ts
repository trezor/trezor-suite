import type { Coins, CryptoId } from 'invity-api';

import {
    bnbAsset,
    btcAsset,
    rippleAsset,
    tronAsset,
    tronTetherAsset,
    unknownAsset,
    usdtAsset,
    usdtOnBscAsset,
} from '@suite-native/trading-fixtures';

import {
    getAssetByEnabledNetworksFilter,
    getCatalogTradeableAssets,
    getDefaultFiatCurrency,
    getFormDraftKeyByTradeType,
} from './utils';

jest.mock('@suite-common/wallet-config', () => {
    const actual = jest.requireActual('@suite-common/wallet-config');

    return {
        ...actual,
        getNetworkByTradeCryptoId: (tradeCryptoId: string) => {
            const network = actual.getNetworkByTradeCryptoId(tradeCryptoId);

            switch (network?.symbol) {
                case 'trx':
                    // mock Tron as debug-only network
                    return {
                        ...network,
                        isDebugOnlyNetwork: true,
                        isExperimentalOnlyNetwork: false,
                    };
                case 'xrp':
                    // mock Ripple as experimental-only network
                    return {
                        ...network,
                        isExperimentalOnlyNetwork: true,
                        isDebugOnlyNetwork: false,
                    };
                default:
                    return network;
            }
        },
        getNetworkByCoingeckoId: (coingeckoId: string) => {
            const network = actual.getNetworkByCoingeckoId(coingeckoId);

            switch (network?.symbol) {
                case 'trx':
                    // mock Tron as debug-only network
                    return {
                        ...network,
                        isDebugOnlyNetwork: true,
                        isExperimentalOnlyNetwork: false,
                    };
                case 'xrp':
                    // mock Ripple as experimental-only network
                    return {
                        ...network,
                        isExperimentalOnlyNetwork: true,
                        isDebugOnlyNetwork: false,
                    };
                default:
                    return network;
            }
        },
    };
});

describe('utils', () => {
    describe('getFormDraftKeyByTradeType', () => {
        it('should return correct form draft key for exchange trade type', () => {
            const result = getFormDraftKeyByTradeType('exchange');
            expect(result).toBe('trading-exchange/');
        });

        it('should return correct form draft key for sell trade type', () => {
            const result = getFormDraftKeyByTradeType('sell');
            expect(result).toBe('trading-sell/');
        });
    });

    describe('getAssetByEnabledNetworksFilter', () => {
        it.each([btcAsset, usdtAsset, tronTetherAsset, tronAsset, bnbAsset, usdtOnBscAsset])(
            `should return true for asset [$symbol] if areDebugOnlyNetworksEnabled FF is enabled`,
            asset => {
                const assetByEnabledNetworksFilter = getAssetByEnabledNetworksFilter(true, false);

                expect(assetByEnabledNetworksFilter(asset)).toBe(true);
            },
        );

        it.each([btcAsset, usdtAsset, rippleAsset])(
            `should return true for asset [$symbol] if areExperimentalOnlyNetworksEnable FF is enabled`,
            asset => {
                const assetByEnabledNetworksFilter = getAssetByEnabledNetworksFilter(false, true);

                expect(assetByEnabledNetworksFilter(asset)).toBe(true);
            },
        );

        it.each([btcAsset, usdtAsset])(
            `should return true for asset [$symbol] if areDebugOnlyNetworksEnabled and areExperimentalOnlyNetworksEnable FFs are disabled`,
            asset => {
                const assetByEnabledNetworksFilter = getAssetByEnabledNetworksFilter(false, false);

                expect(assetByEnabledNetworksFilter(asset)).toBe(true);
            },
        );

        it.each([tronTetherAsset, tronAsset])(
            `should return false for asset [$symbol] if areDebugOnlyNetworksEnabled  FF is disabled`,
            asset => {
                const assetByEnabledNetworksFilter = getAssetByEnabledNetworksFilter(false, true);

                expect(assetByEnabledNetworksFilter(asset)).toBe(false);
            },
        );

        it(`should return false for asset [XRP] if areExperimentalOnlyNetworksEnable FF is disabled`, () => {
            const assetByEnabledNetworksFilter = getAssetByEnabledNetworksFilter(true, false);

            expect(assetByEnabledNetworksFilter(rippleAsset)).toBe(false);
        });

        it('should return false for unknown asset', () => {
            const assetByEnabledNetworksFilter = getAssetByEnabledNetworksFilter(true, true);

            expect(assetByEnabledNetworksFilter(unknownAsset)).toBe(false);
        });
    });

    describe('getCatalogTradeableAssets', () => {
        const services = { buy: true, sell: true, exchange: true };
        const coins: Coins = {
            bitcoin: { symbol: 'btc', name: 'Bitcoin', coingeckoId: 'bitcoin', services },
            ethereum: { symbol: 'eth', name: 'Ethereum', coingeckoId: 'ethereum', services },
            tron: { symbol: 'trx', name: 'Tron', coingeckoId: 'tron', services },
        };
        const getAssets = (
            cryptoIds: readonly CryptoId[],
            { coinsInfo = coins, areDebugOnlyNetworksEnabled = false } = {},
        ) =>
            getCatalogTradeableAssets({
                cryptoIds,
                coins: coinsInfo,
                areDebugOnlyNetworksEnabled,
                areExperimentalOnlyNetworksEnabled: false,
            });

        it('returns the assets of the crypto ids in their order', () => {
            expect(getAssets(['ethereum', 'bitcoin'] as CryptoId[])).toEqual([
                expect.objectContaining({ cryptoId: 'ethereum' }),
                expect.objectContaining({ cryptoId: 'bitcoin' }),
            ]);
        });

        it('skips crypto ids that the coin info does not list', () => {
            expect(getAssets(['bitcoin', 'litecoin'] as CryptoId[])).toEqual([
                expect.objectContaining({ cryptoId: 'bitcoin' }),
            ]);
        });

        it('returns no assets before the coin info loads', () => {
            expect(
                getCatalogTradeableAssets({
                    cryptoIds: ['bitcoin'] as CryptoId[],
                    coins: undefined,
                    areDebugOnlyNetworksEnabled: true,
                    areExperimentalOnlyNetworksEnabled: true,
                }),
            ).toEqual([]);
        });

        it('leaves out assets on a debug-only network unless it is enabled', () => {
            const cryptoIds = ['bitcoin', 'tron'] as CryptoId[];

            expect(getAssets(cryptoIds)).toEqual([
                expect.objectContaining({ cryptoId: 'bitcoin' }),
            ]);
            expect(getAssets(cryptoIds, { areDebugOnlyNetworksEnabled: true })).toEqual([
                expect.objectContaining({ cryptoId: 'bitcoin' }),
                expect.objectContaining({ cryptoId: 'tron' }),
            ]);
        });
    });

    describe('getDefaultFiatCurrency', () => {
        const supportedFiatCurrencies = new Set(['usd', 'eur', 'czk']);

        it('should prefer supported base currency over suggested currency', () => {
            expect(
                getDefaultFiatCurrency({
                    baseCurrency: 'eur',
                    supportedFiatCurrencies,
                    suggestedFiatCurrency: 'czk',
                }),
            ).toBe('eur');
        });

        it('should match base currency case-insensitively', () => {
            expect(getDefaultFiatCurrency({ baseCurrency: 'EUR', supportedFiatCurrencies })).toBe(
                'eur',
            );
        });

        it('should fall back to suggested currency if base currency is not supported', () => {
            expect(
                getDefaultFiatCurrency({
                    baseCurrency: 'jpy',
                    supportedFiatCurrencies,
                    suggestedFiatCurrency: 'CZK',
                }),
            ).toBe('czk');
        });

        it('should fall back to USD if base currency is not supported and nothing is suggested', () => {
            expect(getDefaultFiatCurrency({ baseCurrency: 'jpy', supportedFiatCurrencies })).toBe(
                'usd',
            );
        });
    });
});
