import { type CryptoId } from 'invity-api';

import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    getTradingCatalogSupportedCryptoIds,
    getTradingCoinInfoByCryptoId,
    getTradingCoinSymbolByCryptoId,
    getTradingNativeCoinSymbolByCryptoId,
    getTradingPlatformsInfoByCryptoId,
    getTradingSymbolAndContractAddressByCryptoId,
} from './infoUtils';
import coins from '../__fixtures__/coins.json';
import platforms from '../__fixtures__/platforms.json';

describe('infoUtils', () => {
    it('getTradingCoinInfoByCryptoId should select coin', () => {
        expect(getTradingCoinInfoByCryptoId(coins, 'bitcoin' as CryptoId)).toEqual(coins.bitcoin);
    });

    describe('getTradingCoinSymbolByCryptoId', () => {
        it('should return symbol as uppercase', () => {
            expect(getTradingCoinSymbolByCryptoId(coins, 'bitcoin' as CryptoId)).toBe('BTC');
        });

        it('should return undefined for non-existing coin', () => {
            expect(getTradingCoinSymbolByCryptoId({}, 'bitcoin' as CryptoId)).toBeUndefined();
        });
    });

    it('getTradingPlatformsInfoByCryptoId should select platform', () => {
        expect(getTradingPlatformsInfoByCryptoId(platforms, 'ethereum' as CryptoId)).toEqual({
            id: 'ethereum',
            name: 'Ethereum',
            nativeCoinSymbol: 'eth',
        });
    });

    it.each([
        ['bitcoin', 'btc'],
        ['ethereum', 'eth'],
        ['ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', 'eth'],
        ['unknown', undefined],
    ] as [CryptoId, string][])(
        'getTradingNativeCoinSymbolByCryptoId should return native coin symbol for cryptoId [%s]',
        (cryptoId, expected) => {
            expect(getTradingNativeCoinSymbolByCryptoId(platforms, coins, cryptoId)).toBe(expected);
        },
    );

    describe('getTradingSymbolAndContractAddressByCryptoId', () => {
        it.each([
            ['bitcoin', { coinSymbol: 'BTC', contractAddress: undefined }],
            [
                'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                {
                    coinSymbol: 'USDC',
                    contractAddress: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                },
            ],
        ] as [CryptoId, { coinSymbol: string; contractAddress: string }][])(
            'should return correct data for cryptoId [%s]',
            (cryptoId, expected) => {
                expect(getTradingSymbolAndContractAddressByCryptoId(coins, cryptoId)).toEqual(
                    expected,
                );
            },
        );

        it('should work without coins', () => {
            expect(
                getTradingSymbolAndContractAddressByCryptoId(undefined, 'bitcoin' as CryptoId),
            ).toEqual({
                coinSymbol: undefined,
                contractAddress: undefined,
            });
        });

        it('should work without cryptoId', () => {
            expect(getTradingSymbolAndContractAddressByCryptoId(coins, undefined)).toEqual({
                coinSymbol: undefined,
                contractAddress: undefined,
            });
        });
    });

    describe('getTradingCatalogSupportedCryptoIds', () => {
        const supportedNetworkSymbols = [
            asNetworkSymbol('btc'),
            asNetworkSymbol('eth'),
            asNetworkSymbol('base'),
        ];
        // There can be ids that the coin info does not list.
        const catalogCryptoIds = new Set([
            'eos',
            'bitcoin',
            'ethereum',
            'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
            'base--0x0000000000000000000000000000000000000000',
            'ethereum--0xWithoutObjectInCoinsInfo',
        ] as CryptoId[]);

        it('keeps only the catalog coins that the coin info lists on a supported network', () => {
            expect(
                getTradingCatalogSupportedCryptoIds({
                    catalogCryptoIds,
                    coins,
                    platforms,
                    supportedNetworkSymbols,
                }),
            ).toEqual([
                'bitcoin',
                'ethereum',
                'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                'base--0x0000000000000000000000000000000000000000',
            ]);
        });

        it('orders the coins as the coin info lists them', () => {
            const cryptoIds = new Set([
                'base--0x0000000000000000000000000000000000000000',
                'ethereum',
                'bitcoin',
            ] as CryptoId[]);

            expect(
                getTradingCatalogSupportedCryptoIds({
                    catalogCryptoIds: cryptoIds,
                    coins,
                    platforms,
                    supportedNetworkSymbols,
                }),
            ).toEqual(['bitcoin', 'ethereum', 'base--0x0000000000000000000000000000000000000000']);
        });

        it.each([
            ['the coin info', { catalogCryptoIds, coins: undefined, platforms: undefined }],
            ['the catalog', { catalogCryptoIds: undefined, coins, platforms }],
        ])('is empty before %s loads', (_, catalogs) => {
            expect(
                getTradingCatalogSupportedCryptoIds({ ...catalogs, supportedNetworkSymbols }),
            ).toEqual([]);
        });
    });
});
