import {
    getSellFormPaymentMethod,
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
    it('falls back to the payment method of the highest rate', () => {
        const quotes = [mockSellQuote(), mockSellQuote({ paymentMethod: 'creditCard', rate: 2 })];

        expect(getSellFormPaymentMethod(quotes, 'applePay')).toBe('creditCard');
    });
});

describe('getSellFormQuote', () => {
    it('follows the payment method of the highest rate when the chosen one is not offered', () => {
        const best = mockSellQuote({ rate: 3 });
        const card = mockSellQuote({ exchange: 'provider3', paymentMethod: 'creditCard', rate: 1 });

        expect(
            getSellFormQuote([card, best], { paymentMethod: 'applePay', provider: undefined }),
        ).toBe(best);
    });
});
