import type { Coins, CryptoId, Platforms } from 'invity-api';

import {
    type TradingBuyCatalog,
    type TradingBuyState,
    type TradingExchangeCatalog,
    type TradingExchangeState,
    type TradingInfoCatalog,
    type TradingSellCatalog,
    type TradingSellState,
    type TradingType,
} from '@suite-common/trading';
import { tradingInitialState } from '@suite-native/trading-consts';
import { type TradingState } from '@suite-native/trading-types';

import { buyCexdirect, buyInvity, buyMercuryo } from './buyProviders';
import { buyQuotes } from './buyQuotes';
import { coins } from './coins';
import {
    exchangeCexdirect,
    exchangeInvity,
    exchangeMercuryo,
    exchangeOneInchFusion,
    exchangeOneInchFusionPlus,
} from './exchangeProviders';
import { exchangeQuotes } from './exchangeQuotes';
import { platforms } from './platforms';
import { sellBanxa, sellCexdirect, sellInvity, sellMercuryo, sellMoonpay } from './sellProviders';
import { sellQuotes } from './sellQuotes';

export const getInfoCatalog = (): TradingInfoCatalog => ({
    coins: coins as Coins,
    platforms: platforms as Platforms,
    config: {},
});

export const getBuyCatalog = (): TradingBuyCatalog => ({
    buyInfo: {
        country: 'CZ',
        providers: [buyInvity, buyMercuryo, buyCexdirect],
        defaultAmountsOfFiatCurrencies: new Map([
            ['usd', '150'],
            ['eur', '100'],
            ['czk', '2500'],
        ]),
        suggestedFiatCurrency: 'CZK',
    },
    supportedCryptoCurrencies: new Set([
        'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
        'base--0x0000000000000000000000000000000000000000',
        'ethereum--0xWithoutObjectInCoinsInfo',
        'eos',
        'ethereum',
        'bitcoin',
    ] as CryptoId[]),
    providerInfos: {
        ['invity']: buyInvity,
        ['mercuryo']: buyMercuryo,
        ['cexdirect']: buyCexdirect,
    },
    supportedFiatCurrencies: new Set(['usd', 'eur', 'czk']),
});

export const getSellCatalog = (): TradingSellCatalog => ({
    providerInfos: {
        ['invity']: sellInvity,
        ['mercuryo']: sellMercuryo,
        ['cexdirect']: sellCexdirect,
        ['banxa-sell']: sellBanxa,
        ['moonpay-sell']: sellMoonpay,
    },
    supportedFiatCurrencies: new Set(['usd', 'eur', 'pln']),
    supportedCryptoCurrencies: new Set([
        'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
        'ethereum',
        'bitcoin',
    ] as CryptoId[]),
    country: 'CZ',
});

export const getExchangeCatalog = (): TradingExchangeCatalog => ({
    providerInfos: {
        ['invity']: exchangeInvity,
        ['mercuryo']: exchangeMercuryo,
        ['cexdirect']: exchangeCexdirect,
        ['1inchfusion']: exchangeOneInchFusion,
        ['1inchfusionplus']: exchangeOneInchFusionPlus,
    },
    buyCryptoIds: new Set([
        'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
        'ethereum',
        'bitcoin',
    ] as CryptoId[]),
    sellCryptoIds: new Set([
        'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
        'ethereum--0xWithoutObjectInCoinsInfo',
        'eos',
        'ethereum',
        'bitcoin',
    ] as CryptoId[]),
});

const getInitializedBuyState = () =>
    ({
        ...tradingInitialState.buy,
        quotesRequest: undefined,
        selectedQuote: {
            paymentMethod: 'eps',
        },
        amountLimits: {
            currency: 'BTC',
            minCrypto: '0.0001',
            maxCrypto: '50',
        },
    }) as TradingBuyState;

const getInitializedExchangeState = () =>
    ({
        ...tradingInitialState.exchange,
        amountLimits: {
            currency: 'BTC',
            minCrypto: '0.0001',
            maxCrypto: '50',
        },
    }) as TradingExchangeState;

const getInitializedSellState = () =>
    ({
        ...tradingInitialState.sell,
        amountLimits: {
            currency: 'BTC',
            minCrypto: '0.0001',
            maxCrypto: '50',
        },
    }) as TradingSellState;

export const getInitializedTradingState = (tradeType: TradingType = 'buy') =>
    ({
        ...tradingInitialState,
        buy: getInitializedBuyState(),
        exchange: getInitializedExchangeState(),
        sell: getInitializedSellState(),
        trades: [{ tradeType, data: { orderId: 'trade-order-id-1' } }],
        activeTradingType: tradeType,
        residence: {
            country: undefined,
            wasOnboardingVisited: false,
        },
    }) as TradingState;

export const getInitializedTradingStateWithQuotes = () => {
    const state = getInitializedTradingState();

    state.buy.quotes = buyQuotes as TradingBuyState['quotes'];
    state.exchange.quotes = exchangeQuotes;
    state.sell.quotes = sellQuotes;

    return state;
};
