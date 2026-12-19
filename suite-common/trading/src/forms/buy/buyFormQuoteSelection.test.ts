import { type BuyTrade } from 'invity-api';

import {
    getBuyFormOfferQuotes,
    getBuyFormPaymentMethod,
    getBuyFormQuote,
    getBuyQuotesPerPaymentMethod,
} from './buyFormQuoteSelection';

const mockQuote = (quote: Partial<BuyTrade> = {}): BuyTrade => ({
    exchange: 'provider1',
    paymentMethod: 'creditCard',
    paymentMethodName: 'Credit card',
    rate: 1,
    ...quote,
});

describe('getBuyQuotesPerPaymentMethod', () => {
    it('offers the best rated quote of each payment method, best first', () => {
        const card = mockQuote({ rate: 2 });
        const bank = mockQuote({ paymentMethod: 'bankTransfer', rate: 1 });
        const worseCard = mockQuote({ exchange: 'provider2', rate: 3 });

        expect(getBuyQuotesPerPaymentMethod([card, worseCard, bank])).toEqual([bank, card]);
    });

    it('leaves out quotes without a rate', () => {
        expect(getBuyQuotesPerPaymentMethod([mockQuote({ rate: 0 })])).toEqual([]);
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
    it('offers one quote per provider for the payment method, without failed quotes', () => {
        const offered = mockQuote();
        const quotes = [
            offered,
            mockQuote({ rate: 2 }),
            mockQuote({ exchange: 'provider2', error: 'Amount too low' }),
            mockQuote({ exchange: 'provider3', paymentMethod: 'bankTransfer' }),
        ];

        expect(getBuyFormOfferQuotes(quotes, 'creditCard')).toEqual([
            expect.objectContaining({ exchange: 'provider1' }),
        ]);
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
