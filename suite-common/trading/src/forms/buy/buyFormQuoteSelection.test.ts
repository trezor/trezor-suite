import {
    getBuyFormOfferQuotes,
    getBuyFormPaymentMethod,
    getBuyFormQuote,
    getBuyQuotesPerPaymentMethod,
} from './buyFormQuoteSelection';
import { mockBuyQuote as mockQuote } from '../../../mocks/mockBuyQuote';

describe('getBuyQuotesPerPaymentMethod', () => {
    it('offers the best rated quote of each payment method, best first', () => {
        const card = mockQuote({ rate: 2 });
        const bank = mockQuote({ paymentMethod: 'bankTransfer', rate: 1 });
        const worseCard = mockQuote({ exchange: 'provider2', rate: 3 });

        expect(getBuyQuotesPerPaymentMethod([card, worseCard, bank])).toEqual([bank, card]);
    });
});

describe('getBuyFormPaymentMethod', () => {
    const quotes = [mockQuote(), mockQuote({ paymentMethod: 'bankTransfer', rate: 2 })];

    it('keeps the chosen payment method while a quote offers it', () => {
        expect(getBuyFormPaymentMethod(quotes, 'bankTransfer')).toBe('bankTransfer');
    });

    it('falls back to the payment method of the best quote', () => {
        expect(getBuyFormPaymentMethod(quotes, 'applePay')).toBe('creditCard');
    });

    it('is undefined without quotes', () => {
        expect(getBuyFormPaymentMethod([], 'creditCard')).toBeUndefined();
    });
});

describe('getBuyFormOfferQuotes', () => {
    it('shows the same first provider offer as Continue', () => {
        const first = mockQuote();
        const quotes = [
            first,
            mockQuote({ rate: 2 }),
            mockQuote({ paymentMethod: 'bankTransfer' }),
        ];
        expect(getBuyFormOfferQuotes(quotes, 'creditCard')).toEqual([first]);
        expect(
            getBuyFormQuote(quotes, { paymentMethod: 'creditCard', provider: 'provider1' }),
        ).toBe(first);
    });

    it('offers nothing without a payment method', () => {
        expect(getBuyFormOfferQuotes([mockQuote()], undefined)).toEqual([]);
    });
});

describe('getBuyFormQuote', () => {
    const best = mockQuote();
    const chosen = mockQuote({ exchange: 'provider2', rate: 2 });
    const bank = mockQuote({ exchange: 'provider3', paymentMethod: 'bankTransfer', rate: 3 });
    const quotes = [best, chosen, bank];

    it('is the quote of the chosen provider and payment method', () => {
        expect(
            getBuyFormQuote(quotes, { paymentMethod: 'creditCard', provider: 'provider2' }),
        ).toBe(chosen);
    });

    it('is the first quote of the payment method when the provider offers none', () => {
        expect(
            getBuyFormQuote(quotes, { paymentMethod: 'creditCard', provider: 'provider3' }),
        ).toBe(best);
        expect(getBuyFormQuote(quotes, { paymentMethod: 'creditCard', provider: undefined })).toBe(
            best,
        );
    });

    it('follows the payment method the form falls back to', () => {
        expect(getBuyFormQuote([bank], { paymentMethod: 'creditCard', provider: undefined })).toBe(
            bank,
        );
    });

    it('is undefined without quotes', () => {
        expect(
            getBuyFormQuote([], { paymentMethod: 'creditCard', provider: undefined }),
        ).toBeUndefined();
    });
});
