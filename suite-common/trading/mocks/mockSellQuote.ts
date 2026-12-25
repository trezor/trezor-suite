import { type CryptoId, type SellFiatTrade, type SellFiatTradeQuoteRequest } from 'invity-api';

import { type TradingSellCatalog } from '../src/queries/catalogs/useTradingSellCatalogQuery';
import { mapSellQuote } from '../src/queries/sell/sellQuote';

export const mockSellRequest: SellFiatTradeQuoteRequest = {
    amountInCrypto: true,
    cryptoStringAmount: '0.001',
    fiatCurrency: 'EUR',
    cryptoCurrency: 'bitcoin' as CryptoId,
    country: 'CZ',
};

export const mockRawSellQuote = (overrides: Partial<SellFiatTrade> = {}): SellFiatTrade => ({
    exchange: 'provider1',
    paymentId: 'payment-1',
    quoteId: 'quote-1',
    paymentMethod: 'bankTransfer',
    paymentMethodName: 'Bank Transfer',
    fiatStringAmount: '100',
    fiatCurrency: 'EUR',
    cryptoCurrency: mockSellRequest.cryptoCurrency,
    cryptoStringAmount: '0.001',
    rate: 1,
    ...overrides,
});

export const mockSellCatalog = (...names: string[]): TradingSellCatalog => ({
    country: 'CZ',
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
                type: 'Fiat',
                isActive: true,
                tradedCoins: [],
                tradedFiatCurrencies: [],
                supportedCountries: [],
                supportedSubdivisions: {},
            },
        ]),
    ),
});

export const mockSellQuote = (overrides: Partial<SellFiatTrade> = {}) => {
    const raw = mockRawSellQuote(overrides);
    const result = mapSellQuote({
        raw,
        request: mockSellRequest,
        sellCatalog: mockSellCatalog(raw.exchange ?? ''),
    });
    if (!result) {
        throw new Error('Incomplete test quote');
    }

    return result;
};
