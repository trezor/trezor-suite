import { type CryptoId, type SellFiatTrade, type SellFiatTradeQuoteRequest } from 'invity-api';

import { getSellQuoteShortfall } from './sellQuoteShortfallUtils';

const BITCOIN_CRYPTO_ID = 'bitcoin' as CryptoId;

const quote = {
    exchange: 'test-sell',
    fiatCurrency: 'USD',
    fiatStringAmount: '90',
    cryptoCurrency: BITCOIN_CRYPTO_ID,
    cryptoStringAmount: '0.8',
} satisfies SellFiatTrade;

const cryptoRequest = {
    amountInCrypto: true,
    fiatCurrency: 'USD',
    cryptoCurrency: BITCOIN_CRYPTO_ID,
    cryptoStringAmount: '1',
} satisfies SellFiatTradeQuoteRequest;

const fiatRequest = {
    amountInCrypto: false,
    fiatCurrency: 'USD',
    cryptoCurrency: BITCOIN_CRYPTO_ID,
    fiatStringAmount: '100',
} satisfies SellFiatTradeQuoteRequest;

describe('getSellQuoteShortfall', () => {
    it('compares the sold crypto amount when crypto was requested', () => {
        expect(getSellQuoteShortfall(quote, cryptoRequest)).toEqual({
            shortfallRatio: expect.closeTo(0.2),
            cryptoShortfall: { amount: '0.2', cryptoId: BITCOIN_CRYPTO_ID },
        });
    });

    it('compares the fiat amount when fiat was requested', () => {
        expect(getSellQuoteShortfall(quote, fiatRequest)).toEqual({
            shortfallRatio: 0.1,
            fiatShortfall: { amount: 10, currency: 'usd' },
        });
    });
});
