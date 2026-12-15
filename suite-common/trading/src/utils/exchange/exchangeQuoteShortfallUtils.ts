import { type ExchangeTrade, type ExchangeTradeQuoteRequest } from 'invity-api';

import {
    type RequestedAmountShortfall,
    getRequestedAmountShortfall,
} from '../requestedAmountShortfallUtils';

export const getExchangeQuoteShortfall = (
    quote: ExchangeTrade,
    quotesRequest: ExchangeTradeQuoteRequest | undefined,
): RequestedAmountShortfall | null => {
    if (!quotesRequest) {
        return null;
    }

    return getRequestedAmountShortfall({
        requestedAmount: quotesRequest.sendStringAmount,
        quoteAmount: quote.sendStringAmount,
        cryptoId: quote.send,
    });
};
