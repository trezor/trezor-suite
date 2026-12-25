import { type CryptoId, type SellFiatTrade } from 'invity-api';

import { mapSellQuote } from './sellQuote';
import { mockRawSellQuote, mockSellCatalog, mockSellRequest } from '../../../mocks';

const mapQuote = (overrides: Partial<SellFiatTrade> = {}) =>
    mapSellQuote({
        raw: mockRawSellQuote(overrides),
        request: mockSellRequest,
        sellCatalog: mockSellCatalog('provider1'),
    });

describe('mapSellQuote', () => {
    it('maps a complete quote with the catalog data', () => {
        expect(mapQuote()).toMatchObject({
            provider: { id: 'provider1', name: 'Brand' },
            paymentMethod: { id: 'bankTransfer', name: 'Bank Transfer' },
            fiatAmount: '100',
            cryptoAmount: '0.001',
            requestedSide: 'crypto',
        });
    });

    it('names the side the request asked for', () => {
        const quote = mapSellQuote({
            raw: mockRawSellQuote(),
            request: { ...mockSellRequest, amountInCrypto: false, fiatStringAmount: '100' },
            sellCatalog: mockSellCatalog('provider1'),
        });

        expect(quote?.requestedSide).toBe('fiat');
    });

    it.each<[string, Partial<SellFiatTrade>]>([
        ['without a payment method', { paymentMethod: undefined }],
        ['without a payment method name', { paymentMethodName: undefined }],
        ['with a non-positive amount', { cryptoStringAmount: '0' }],
        ['with a zero rate', { rate: 0 }],
        ['without a crypto currency', { cryptoCurrency: '' as CryptoId }],
        ['of a provider missing from the sell catalog', { exchange: 'provider2' }],
    ])('drops a quote %s', (_, overrides) => {
        expect(mapQuote(overrides)).toBeUndefined();
    });
});
