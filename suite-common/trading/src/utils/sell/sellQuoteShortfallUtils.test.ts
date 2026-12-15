import { type CryptoId, type SellFiatTrade, type SellFiatTradeQuoteRequest } from 'invity-api';

import { getSellQuoteShortfall } from './sellQuoteShortfallUtils';

const ETHEREUM_CRYPTO_ID = 'ethereum' as CryptoId;

const quote = {
    exchange: 'test-sell',
    fiatCurrency: 'USD',
    fiatStringAmount: '70',
    cryptoCurrency: ETHEREUM_CRYPTO_ID,
    cryptoStringAmount: '2',
    orderId: 'order-id-sell',
} satisfies SellFiatTrade;

const cryptoRequest = {
    amountInCrypto: true,
    cryptoCurrency: ETHEREUM_CRYPTO_ID,
    fiatCurrency: 'USD',
    country: 'CZ',
    cryptoStringAmount: '2.5',
    flows: ['BANK_ACCOUNT', 'PAYMENT_GATE'],
} satisfies SellFiatTradeQuoteRequest;

const fiatRequest = {
    amountInCrypto: false,
    cryptoCurrency: ETHEREUM_CRYPTO_ID,
    fiatCurrency: 'USD',
    country: 'CZ',
    fiatStringAmount: '100',
    flows: ['BANK_ACCOUNT', 'PAYMENT_GATE'],
} satisfies SellFiatTradeQuoteRequest;

describe('getSellQuoteShortfall', () => {
    it('compares the sold crypto amount when crypto was requested', () => {
        expect(getSellQuoteShortfall(quote, cryptoRequest)).toEqual({
            shortfallRatio: 0.2,
            cryptoShortfall: { amount: '0.5', cryptoId: ETHEREUM_CRYPTO_ID },
        });
    });

    it('compares the fiat amount when fiat was requested', () => {
        expect(getSellQuoteShortfall(quote, fiatRequest)).toEqual({
            shortfallRatio: expect.closeTo(0.3),
            fiatShortfall: { amount: 30, currency: 'usd' },
        });
    });

    it('returns null without a quotes request', () => {
        expect(getSellQuoteShortfall(quote, undefined)).toBeNull();
    });
});
