import { SUITE_TRADING_REDIRECT_DEEPLINKS } from '@trezor/urls';
import { safeParseUrl } from '@trezor/utils';

import { type TradingBuyType, type TradingSellType, type TradingTransaction } from '../types';

export type TradingRedirectResolution =
    { type: 'apply'; hash: string } | { type: 'form'; tradeType: TradingBuyType | TradingSellType };

const safeDecodeURIComponent = (value: string) => {
    try {
        return decodeURIComponent(value);
    } catch {
        return undefined;
    }
};

const readDeeplink = (uri: string) => {
    const decodedUri = safeDecodeURIComponent(uri);
    const parsedUri = decodedUri ? safeParseUrl(decodedUri) : null;
    const redirectPath = parsedUri?.searchParams.get('p');
    const decodedPath = redirectPath ? safeDecodeURIComponent(redirectPath) : undefined;
    const [, rawHash] = decodedPath?.split('/coinmarket-redirect/') ?? [];
    const hash = rawHash?.split('?')[0];

    if (!parsedUri || !hash) {
        return undefined;
    }

    return {
        deeplink: `${parsedUri.protocol}//${parsedUri.hostname}`,
        hash,
        params: hash.split('/'),
    };
};

const hasBuyTrade = (trades: TradingTransaction[], transactionId: string | undefined) =>
    !!transactionId &&
    trades.some(
        trade =>
            trade.tradeType === 'buy' &&
            (trade.key === transactionId || trade.data.originalPaymentId === transactionId),
    );

const hasSellTrade = (trades: TradingTransaction[], params: string[]) => {
    const cryptoCurrency = params[8];
    const orderId = params[10];

    return (
        !!orderId &&
        trades.some(
            trade =>
                trade.tradeType === 'sell' &&
                trade.key === orderId &&
                trade.data.cryptoCurrency === cryptoCurrency,
        )
    );
};

const hasExchangeTrade = (trades: TradingTransaction[], params: string[]) => {
    const send = params[4];
    const receive = params[5];
    const quoteId = params[7];

    return (
        !!quoteId &&
        trades.some(
            trade =>
                trade.tradeType === 'exchange' &&
                trade.data.quoteId === quoteId &&
                trade.data.send === send &&
                trade.data.receive === receive,
        )
    );
};

type ResolveTradingRedirectDeeplinkParams = {
    uri: string;
    trades: TradingTransaction[];
};

export const resolveTradingRedirectDeeplink = ({
    uri,
    trades,
}: ResolveTradingRedirectDeeplinkParams): TradingRedirectResolution | undefined => {
    const parsed = readDeeplink(uri);

    if (!parsed) {
        return undefined;
    }

    const { deeplink, hash, params } = parsed;
    const [routeType, , , , flag] = params;
    const apply = { type: 'apply', hash } as const;

    if (deeplink === SUITE_TRADING_REDIRECT_DEEPLINKS.buy && routeType === 'offers') {
        return { type: 'form', tradeType: 'buy' };
    }
    if (deeplink === SUITE_TRADING_REDIRECT_DEEPLINKS.buy && routeType === 'detail') {
        return hasBuyTrade(trades, params[4]) ? apply : undefined;
    }
    if (deeplink === SUITE_TRADING_REDIRECT_DEEPLINKS.sell && routeType === 'sell-offers') {
        if (!flag?.startsWith('p-')) {
            return { type: 'form', tradeType: 'sell' };
        }

        return hasSellTrade(trades, params) ? apply : undefined;
    }
    if (deeplink === SUITE_TRADING_REDIRECT_DEEPLINKS.exchange && routeType === 'exchange-offers') {
        return hasExchangeTrade(trades, params) ? apply : undefined;
    }

    return undefined;
};
