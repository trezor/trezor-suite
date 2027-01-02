import { withQuoteIds } from './quoteIdsUtils';
import { mockRawSellQuote } from '../../mocks';

describe('withQuoteIds', () => {
    it('keeps the payment id the provider sent', () => {
        expect(withQuoteIds(mockRawSellQuote({ paymentId: 'provider-payment' })).paymentId).toBe(
            'provider-payment',
        );
    });

    it('fills a missing payment id', () => {
        const withEmptyPaymentId = withQuoteIds(mockRawSellQuote({ paymentId: '' }));
        const withoutPaymentId = withQuoteIds(mockRawSellQuote({ paymentId: undefined }));

        expect(withEmptyPaymentId.paymentId).toEqual(expect.any(String));
        expect(withEmptyPaymentId.paymentId).not.toBe('');
        expect(withoutPaymentId.paymentId).toEqual(expect.any(String));
    });

    it('gives every quote a new order id', () => {
        const quote = mockRawSellQuote({ orderId: 'previous-order' });

        expect(withQuoteIds(quote).orderId).not.toBe('previous-order');
        expect(withQuoteIds(quote).orderId).not.toBe(withQuoteIds(quote).orderId);
    });

    it('leaves the quote it got untouched', () => {
        const quote = mockRawSellQuote();
        const original = { ...quote };

        expect(withQuoteIds(quote)).toMatchObject(original);
        expect(quote).toEqual(original);
    });
});
