import { type BuyTrade, type BuyTradeQuoteRequest, type CryptoId } from 'invity-api';

import { getBuyQuoteShortfall } from './buyQuoteShortfallUtils';

const BITCOIN_CRYPTO_ID = 'bitcoin' as CryptoId;

const quote = {
    exchange: 'test-buy',
    fiatCurrency: 'USD',
    fiatStringAmount: '90',
    receiveCurrency: BITCOIN_CRYPTO_ID,
    receiveStringAmount: '0.8',
    orderId: 'order-id-buy',
} satisfies BuyTrade;

const cryptoRequest = {
    wantCrypto: true,
    fiatCurrency: 'USD',
    receiveCurrency: BITCOIN_CRYPTO_ID,
    cryptoStringAmount: '1',
} satisfies BuyTradeQuoteRequest;

const fiatRequest = {
    wantCrypto: false,
    fiatCurrency: 'USD',
    receiveCurrency: BITCOIN_CRYPTO_ID,
    fiatStringAmount: '100',
} satisfies BuyTradeQuoteRequest;

describe('getBuyQuoteShortfall', () => {
    it('compares the received crypto amount when crypto was requested', () => {
        expect(getBuyQuoteShortfall(quote, cryptoRequest)).toEqual({
            shortfallRatio: expect.closeTo(0.2),
            cryptoShortfall: { amount: '0.2', cryptoId: BITCOIN_CRYPTO_ID },
        });
    });

    it('compares the fiat amount when fiat was requested', () => {
        expect(getBuyQuoteShortfall(quote, fiatRequest)).toEqual({
            shortfallRatio: 0.1,
            fiatShortfall: { amount: 10, currency: 'usd' },
        });
    });
});
