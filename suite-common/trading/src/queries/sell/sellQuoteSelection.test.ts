import {
    getSellFormPaymentMethod,
    getSellFormProviderQuotes,
    getSellFormQuote,
    getSellQuotesPerPaymentMethod,
} from './sellQuoteSelection';
import { mockSellQuote } from '../../../mocks';

describe('getSellQuotesPerPaymentMethod', () => {
    it('offers the first quote of each payment method, highest rate first', () => {
        const bank = mockSellQuote({ rate: 2 });
        const card = mockSellQuote({ paymentMethod: 'creditCard', rate: 3 });
        const laterBank = mockSellQuote({ exchange: 'provider2', rate: 4 });

        expect(getSellQuotesPerPaymentMethod([bank, laterBank, card])).toEqual([card, bank]);
    });
});

describe('getSellFormPaymentMethod', () => {
    const quotes = [mockSellQuote(), mockSellQuote({ paymentMethod: 'creditCard', rate: 2 })];

    it('keeps the chosen payment method while a quote offers it', () => {
        expect(getSellFormPaymentMethod(quotes, 'bankTransfer')).toBe('bankTransfer');
    });

    it('falls back to the payment method of the highest rate', () => {
        expect(getSellFormPaymentMethod(quotes, 'applePay')).toBe('creditCard');
    });

    it('is undefined without quotes', () => {
        expect(getSellFormPaymentMethod([], 'bankTransfer')).toBeUndefined();
    });
});

describe('getSellFormProviderQuotes', () => {
    it('offers the first quote of each provider for the payment method', () => {
        const first = mockSellQuote();
        const other = mockSellQuote({ exchange: 'provider2' });
        const quotes = [
            first,
            mockSellQuote({ rate: 2 }),
            other,
            mockSellQuote({ exchange: 'provider3', paymentMethod: 'creditCard' }),
        ];

        expect(getSellFormProviderQuotes(quotes, 'bankTransfer')).toEqual([first, other]);
    });

    it('offers nothing without a payment method', () => {
        expect(getSellFormProviderQuotes([mockSellQuote()], undefined)).toEqual([]);
    });
});

describe('getSellFormQuote', () => {
    const best = mockSellQuote({ rate: 3 });
    const chosen = mockSellQuote({ exchange: 'provider2', rate: 2 });
    const card = mockSellQuote({ exchange: 'provider3', paymentMethod: 'creditCard', rate: 1 });
    const quotes = [best, chosen, card];

    it('is the quote of the chosen provider and payment method', () => {
        expect(
            getSellFormQuote(quotes, { paymentMethod: 'bankTransfer', provider: 'provider2' }),
        ).toBe(chosen);
    });

    it.each(['provider3', undefined])(
        'is the first quote of the payment method when the provider %s offers none for it',
        provider => {
            expect(getSellFormQuote(quotes, { paymentMethod: 'bankTransfer', provider })).toBe(
                best,
            );
        },
    );

    it('follows the payment method of the highest rate when the chosen one is not offered', () => {
        expect(getSellFormQuote(quotes, { paymentMethod: 'applePay', provider: undefined })).toBe(
            best,
        );
    });

    it('is undefined without quotes', () => {
        expect(
            getSellFormQuote([], { paymentMethod: 'bankTransfer', provider: undefined }),
        ).toBeUndefined();
    });
});
