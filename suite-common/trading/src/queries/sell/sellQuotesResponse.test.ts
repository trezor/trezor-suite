import { getSellQuotesAndAmountLimits } from './sellQuotesResponse';
import { mockRawSellQuote, mockSellRequest } from '../../../mocks';

describe('getSellQuotesAndAmountLimits', () => {
    it('keeps the successful quotes of the requested currency', () => {
        const offered = mockRawSellQuote();
        const failed = mockRawSellQuote({ exchange: 'provider2', error: 'Amount too low' });
        const alternative = mockRawSellQuote({
            exchange: 'provider3',
            tags: ['alternativeCurrency'],
        });

        const { quotes, amountLimits } = getSellQuotesAndAmountLimits({
            quotes: [offered, failed, alternative],
            request: mockSellRequest,
            cryptoCurrencyLabel: 'BTC',
        });

        expect(quotes).toEqual([{ ...offered, orderId: expect.any(String) }]);
        expect(amountLimits).toBeUndefined();
    });

    it('reports the limit when every quote failed on it', () => {
        const { quotes, amountLimits } = getSellQuotesAndAmountLimits({
            quotes: [
                mockRawSellQuote({ error: 'Amount too low', minCrypto: 0.002 }),
                mockRawSellQuote({
                    exchange: 'provider2',
                    error: 'Amount too low',
                    minCrypto: 0.005,
                }),
            ],
            request: mockSellRequest,
            cryptoCurrencyLabel: 'BTC',
        });

        expect(quotes).toEqual([]);
        expect(amountLimits).toEqual({ currency: 'BTC', minCrypto: '0.002' });
    });

    it('reports no limit without quotes', () => {
        expect(
            getSellQuotesAndAmountLimits({
                quotes: [],
                request: mockSellRequest,
                cryptoCurrencyLabel: 'BTC',
            }),
        ).toEqual({ quotes: [], amountLimits: undefined });
    });
});
