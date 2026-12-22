import { type BuyTrade, type CryptoId } from 'invity-api';

import { mapBuyQuote } from './buyQuote';
import {
    mockBuyCatalog,
    mockBuyInfoCatalog,
    mockBuyRequest,
    mockRawBuyQuote,
} from '../../../mocks';

const mapQuote = (overrides: Partial<BuyTrade> = {}) =>
    mapBuyQuote({
        raw: mockRawBuyQuote(overrides),
        request: mockBuyRequest,
        buyCatalog: mockBuyCatalog('provider1'),
        infoCatalog: mockBuyInfoCatalog,
    });

describe('mapBuyQuote', () => {
    it('maps a complete quote with the catalog data', () => {
        expect(mapQuote()).toMatchObject({
            provider: { id: 'provider1', name: 'Brand', companyName: 'Company' },
            paymentMethod: { id: 'creditCard', name: 'Credit Card' },
            cryptoSymbol: 'BTC',
            cryptoName: 'Bitcoin',
        });
    });

    it.each<[string, Partial<BuyTrade>]>([
        ['without a payment method name', { paymentMethodName: undefined }],
        ['with a non-positive amount', { fiatStringAmount: '0' }],
        ['with a zero rate', { rate: 0 }],
        ['of a provider missing from the buy catalog', { exchange: 'provider2' }],
        ['of a coin missing from the info catalog', { receiveCurrency: 'unknown' as CryptoId }],
    ])('drops a quote %s', (_, overrides) => {
        expect(mapQuote(overrides)).toBeUndefined();
    });
});
