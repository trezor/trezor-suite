import { type CryptoId, type ExchangeTrade, type ExchangeTradeQuoteRequest } from 'invity-api';

import { getExchangeQuoteShortfall } from './exchangeQuoteShortfallUtils';

const BITCOIN_CRYPTO_ID = 'bitcoin' as CryptoId;
const ETHEREUM_CRYPTO_ID = 'ethereum' as CryptoId;

const quote = {
    exchange: 'test-exchange',
    send: BITCOIN_CRYPTO_ID,
    sendStringAmount: '1.5',
    receive: ETHEREUM_CRYPTO_ID,
    receiveStringAmount: '10',
    orderId: 'order-id-exchange',
    rate: 100,
    min: 0,
    max: 100,
} satisfies ExchangeTrade;

const quotesRequest = {
    send: BITCOIN_CRYPTO_ID,
    receive: ETHEREUM_CRYPTO_ID,
    sendStringAmount: '2',
} satisfies ExchangeTradeQuoteRequest;

describe('getExchangeQuoteShortfall', () => {
    it('compares the sent crypto amount', () => {
        expect(getExchangeQuoteShortfall(quote, quotesRequest)).toEqual({
            shortfallRatio: 0.25,
            cryptoShortfall: { amount: '0.5', cryptoId: BITCOIN_CRYPTO_ID },
        });
    });

    it('returns null when the quote has no send currency', () => {
        expect(getExchangeQuoteShortfall({ ...quote, send: undefined }, quotesRequest)).toBeNull();
    });

    it('returns null without a quotes request', () => {
        expect(getExchangeQuoteShortfall(quote, undefined)).toBeNull();
    });
});
