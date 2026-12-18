import { type BuyTrade, type CryptoId, type ExchangeTrade, type SellFiatTrade } from 'invity-api';

import {
    type TradingTransaction,
    type TradingTransactionBuy,
    type TradingTransactionExchange,
    type TradingTransactionSell,
} from '../types';
import { resolveTradingRedirectDeeplink } from './tradingRedirectUtils';

const USDT = 'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId;

const BUY_DETAIL_HASH = 'detail/btc/normal/1/buy-payment-id';
const BUY_OFFERS_HASH = 'offers/btc/normal/1/qc/CZ/EUR/0.001/bitcoin/creditCard';
const SELL_ORDER_HASH =
    'sell-offers/btc/normal/1/p-qf/CZ/EUR/10/bitcoin/creditCard/sell-order-id/custom/1/2/3/4';
const SELL_NO_ORDER_HASH =
    'sell-offers/btc/normal/1/qc/CZ/EUR/0.001/bitcoin/creditCard/custom/1/2/3';
const EXCHANGE_HASH = `exchange-offers/eth/normal/0/${USDT}/bitcoin/100/quote-id/custom/1/2/3/4`;

const CONFIRMED_IMPACT_HASH = `sell-offers/eth/normal/999/p-qf/CZ/EUR/100/${USDT}/creditCard/fake-order-999/custom/9.9/0/0/21000`;

const createDeeplink = (host: string, hash: string) =>
    `trezorsuite://${host}?p=${encodeURIComponent(`/coinmarket-redirect/${hash}`)}`;

const buyTrade: TradingTransactionBuy = {
    tradeType: 'buy',
    date: '2026-11-30T10:00:00.000Z',
    key: 'buy-key',
    data: {
        fiatStringAmount: '100',
        receiveStringAmount: '0.001',
        receiveCurrency: 'bitcoin' as CryptoId,
        paymentId: 'buy-key',
        originalPaymentId: 'buy-payment-id',
        status: 'SUBMITTED',
    } satisfies BuyTrade,
    selectedAccountKey: undefined,
    receiveAccountKey: undefined,
};

const sellTrade: TradingTransactionSell = {
    tradeType: 'sell',
    date: '2026-11-30T10:00:00.000Z',
    key: 'sell-order-id',
    data: {
        cryptoStringAmount: '0.001',
        fiatStringAmount: '10',
        cryptoCurrency: 'bitcoin' as CryptoId,
        orderId: 'sell-order-id',
        status: 'SUBMITTED',
    } satisfies SellFiatTrade,
    sendAccountKey: undefined,
};

const exchangeTrade: TradingTransactionExchange = {
    tradeType: 'exchange',
    date: '2026-11-30T10:00:00.000Z',
    key: 'partner-order-id',
    data: {
        send: USDT,
        receive: 'bitcoin' as CryptoId,
        sendStringAmount: '100',
        receiveStringAmount: '0.001',
        orderId: 'partner-order-id',
        quoteId: 'quote-id',
        status: 'CONFIRM',
    } satisfies ExchangeTrade,
    sendAccountKey: undefined,
};

const trades: TradingTransaction[] = [buyTrade, sellTrade, exchangeTrade];

describe('resolveTradingRedirectDeeplink', () => {
    it.each([
        ['buy-redirect', BUY_DETAIL_HASH],
        ['sell-redirect', SELL_ORDER_HASH],
        ['exchange-redirect', EXCHANGE_HASH],
    ])('applies %s for a stored trade', (host, hash) => {
        expect(resolveTradingRedirectDeeplink({ uri: createDeeplink(host, hash), trades })).toEqual(
            { type: 'apply', hash },
        );
    });

    it.each([
        ['buy-redirect', BUY_OFFERS_HASH, 'buy'],
        ['sell-redirect', SELL_NO_ORDER_HASH, 'sell'],
    ])('opens the form for %s without a trade id', (host, hash, tradeType) => {
        expect(resolveTradingRedirectDeeplink({ uri: createDeeplink(host, hash), trades })).toEqual(
            { type: 'form', tradeType },
        );
    });

    it.each<[string, string, string, TradingTransaction[]]>([
        ['no stored trade', 'buy-redirect', BUY_DETAIL_HASH, []],
        [
            'exchange trade matching only by order id',
            'exchange-redirect',
            EXCHANGE_HASH.replace('quote-id', 'partner-order-id'),
            trades,
        ],
        [
            'currency different from the stored trade',
            'sell-redirect',
            SELL_ORDER_HASH.replace('bitcoin', 'litecoin'),
            trades,
        ],
        ['cross host', 'buy-redirect', SELL_ORDER_HASH, trades],
        ['host with a suffix', 'buy-redirect-x', BUY_DETAIL_HASH, trades],
        ['link from the confirmed impact', 'sell-redirect', CONFIRMED_IMPACT_HASH, trades],
    ])('rejects %s', (_, host, hash, storedTrades) => {
        expect(
            resolveTradingRedirectDeeplink({
                uri: createDeeplink(host, hash),
                trades: storedTrades,
            }),
        ).toBeUndefined();
    });

    it('rejects a malformed percent encoding without throwing', () => {
        expect(
            resolveTradingRedirectDeeplink({
                uri: 'trezorsuite://buy-redirect?p=%E0%A4%A',
                trades,
            }),
        ).toBeUndefined();
    });
});
