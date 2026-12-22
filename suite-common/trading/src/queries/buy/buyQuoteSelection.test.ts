import {
    getBuyFormPaymentMethod,
    getBuyFormProviderQuotes,
    getBuyFormQuote,
    getBuyQuotesPerPaymentMethod,
} from './buyQuoteSelection';
import { mockBuyQuote } from '../../../mocks';

describe('getBuyQuotesPerPaymentMethod', () => {
    it('offers the first quote of each payment method, lowest rate first', () => {
        const card = mockBuyQuote({ rate: 2 });
        const bank = mockBuyQuote({ paymentMethod: 'bankTransfer', rate: 1 });
        const laterCard = mockBuyQuote({ exchange: 'provider2', rate: 3 });

        expect(getBuyQuotesPerPaymentMethod([card, laterCard, bank])).toEqual([bank, card]);
    });
});

describe('getBuyFormPaymentMethod', () => {
    const quotes = [mockBuyQuote(), mockBuyQuote({ paymentMethod: 'bankTransfer', rate: 2 })];

    it('keeps the chosen payment method while a quote offers it', () => {
        expect(getBuyFormPaymentMethod(quotes, 'bankTransfer')).toBe('bankTransfer');
    });

    it('falls back to the payment method of the lowest rate', () => {
        expect(getBuyFormPaymentMethod(quotes, 'applePay')).toBe('creditCard');
    });

    it('is undefined without quotes', () => {
        expect(getBuyFormPaymentMethod([], 'creditCard')).toBeUndefined();
    });
});

describe('getBuyFormProviderQuotes', () => {
    it('offers the first quote of each provider for the payment method', () => {
        const first = mockBuyQuote();
        const other = mockBuyQuote({ exchange: 'provider2' });
        const quotes = [
            first,
            mockBuyQuote({ rate: 2 }),
            other,
            mockBuyQuote({ exchange: 'provider3', paymentMethod: 'bankTransfer' }),
        ];

        expect(getBuyFormProviderQuotes(quotes, 'creditCard')).toEqual([first, other]);
    });

    it('offers nothing without a payment method', () => {
        expect(getBuyFormProviderQuotes([mockBuyQuote()], undefined)).toEqual([]);
    });
});

describe('getBuyFormQuote', () => {
    const best = mockBuyQuote();
    const chosen = mockBuyQuote({ exchange: 'provider2', rate: 2 });
    const bank = mockBuyQuote({ exchange: 'provider3', paymentMethod: 'bankTransfer', rate: 3 });
    const quotes = [best, chosen, bank];

    it('is the first offered quote of the chosen provider and payment method', () => {
        const laterChosen = mockBuyQuote({ exchange: 'provider2', rate: 3 });

        expect(
            getBuyFormQuote([...quotes, laterChosen], {
                paymentMethod: 'creditCard',
                provider: 'provider2',
            }),
        ).toBe(chosen);
    });

    it.each(['provider3', undefined])(
        'is the first quote of the payment method when the provider %s offers none for it',
        provider => {
            expect(getBuyFormQuote(quotes, { paymentMethod: 'creditCard', provider })).toBe(best);
        },
    );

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
