import { type BuyTrade, type BuyTradeQuoteRequest, type CryptoId } from 'invity-api';

import { mockTradingInfoCatalog } from './mockTradingInfoCatalog';
import { mapBuyQuote } from '../src/queries/buy/buyQuote';
import { type BuyCatalog } from '../src/queries/catalogs/useBuyCatalogQuery';

export const mockBuyRequest: BuyTradeQuoteRequest = {
    wantCrypto: false,
    fiatStringAmount: '100',
    fiatCurrency: 'EUR',
    receiveCurrency: 'bitcoin' as CryptoId,
    country: 'CZ',
};

export const mockRawBuyQuote = (overrides: Partial<BuyTrade> = {}): BuyTrade => ({
    exchange: 'provider1',
    paymentId: 'payment-1',
    quoteId: 'quote-1',
    paymentMethod: 'creditCard',
    paymentMethodName: 'Credit Card',
    fiatStringAmount: '100',
    fiatCurrency: 'EUR',
    receiveCurrency: mockBuyRequest.receiveCurrency,
    receiveStringAmount: '0.001',
    rate: 1,
    ...overrides,
});

export const mockBuyCatalog = (...names: string[]): BuyCatalog => ({
    buyInfo: { country: 'CZ', providers: [], defaultAmountsOfFiatCurrencies: new Map() },
    supportedCryptoCurrencies: new Set(),
    supportedFiatCurrencies: new Set(),
    providerInfos: Object.fromEntries(
        names.map(name => [
            name,
            {
                name,
                companyName: 'Company',
                brandName: 'Brand',
                logo: 'logo',
                termsUrl: 'https://example.com/terms',
                isActive: true,
                tradedCoins: [],
                tradedFiatCurrencies: [],
                paymentMethods: [],
                supportedCountries: [],
                supportedSubdivisions: {},
            },
        ]),
    ),
});

export const mockBuyInfoCatalog = mockTradingInfoCatalog({
    coins: {
        bitcoin: {
            name: 'Bitcoin',
            symbol: 'btc',
            coingeckoId: 'bitcoin',
            services: { buy: true, sell: true, exchange: true },
        },
        ethereum: {
            name: 'Ethereum',
            symbol: 'eth',
            coingeckoId: 'ethereum',
            services: { buy: true, sell: true, exchange: true },
        },
    },
});

export const mockBuyQuote = (overrides: Partial<BuyTrade> = {}) => {
    const raw = mockRawBuyQuote(overrides);
    const result = mapBuyQuote({
        raw,
        request: mockBuyRequest,
        buyCatalog: mockBuyCatalog(raw.exchange ?? ''),
        infoCatalog: mockBuyInfoCatalog,
    });
    if (!result) {
        throw new Error('Incomplete test quote');
    }

    return result;
};
