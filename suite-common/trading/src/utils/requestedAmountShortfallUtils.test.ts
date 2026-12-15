import { type CryptoId } from 'invity-api';

import { getRequestedAmountShortfall } from './requestedAmountShortfallUtils';

const BITCOIN_CRYPTO_ID = 'bitcoin' as CryptoId;

describe('getRequestedAmountShortfall', () => {
    it('returns crypto shortfall when cryptoId is given', () => {
        expect(
            getRequestedAmountShortfall({
                requestedAmount: '0.3',
                quoteAmount: '0.1',
                cryptoId: BITCOIN_CRYPTO_ID,
            }),
        ).toEqual({
            shortfallRatio: expect.closeTo(2 / 3),
            cryptoShortfall: { amount: '0.2', cryptoId: BITCOIN_CRYPTO_ID },
        });
    });

    it('returns fiat shortfall in the given currency', () => {
        expect(
            getRequestedAmountShortfall({
                requestedAmount: '100',
                quoteAmount: '90',
                fiatCurrency: 'usd',
            }),
        ).toEqual({
            shortfallRatio: 0.1,
            fiatShortfall: { amount: 10, currency: 'usd' },
        });
    });

    it('returns null without cryptoId and fiat currency', () => {
        expect(
            getRequestedAmountShortfall({ requestedAmount: '100', quoteAmount: '90' }),
        ).toBeNull();
    });

    it.each([
        ['quote equals request', '100', '100'],
        ['quote exceeds request', '100', '110'],
        ['missing request', undefined, '90'],
        ['missing quote', '100', undefined],
        ['zero request', '0', '90'],
        ['invalid quote', '100', 'abc'],
    ])('returns null when %s', (_, requestedAmount, quoteAmount) => {
        expect(
            getRequestedAmountShortfall({ requestedAmount, quoteAmount, fiatCurrency: 'usd' }),
        ).toBeNull();
    });
});
