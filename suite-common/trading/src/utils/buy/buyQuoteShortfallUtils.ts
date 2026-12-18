import { type BuyTrade, type BuyTradeQuoteRequest } from 'invity-api';

import { mapFiatCurrencyCodeToBaseCurrencyCode } from '../currencyUtils';
import {
    type RequestedAmountShortfall,
    getRequestedAmountShortfall,
} from '../requestedAmountShortfallUtils';

export const getBuyQuoteShortfall = (
    quote: BuyTrade,
    quotesRequest: BuyTradeQuoteRequest | undefined,
): RequestedAmountShortfall | null => {
    if (!quotesRequest) {
        return null;
    }

    if (quotesRequest.wantCrypto) {
        return getRequestedAmountShortfall({
            requestedAmount: quotesRequest.cryptoStringAmount,
            quoteAmount: quote.receiveStringAmount,
            cryptoId: quote.receiveCurrency,
        });
    }

    return getRequestedAmountShortfall({
        requestedAmount: quotesRequest.fiatStringAmount,
        quoteAmount: quote.fiatStringAmount,
        fiatCurrency: mapFiatCurrencyCodeToBaseCurrencyCode(quote.fiatCurrency),
    });
};
