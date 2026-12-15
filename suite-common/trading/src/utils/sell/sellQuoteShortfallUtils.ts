import { type SellFiatTrade, type SellFiatTradeQuoteRequest } from 'invity-api';

import { mapFiatCurrencyCodeToBaseCurrencyCode } from '../currencyUtils';
import {
    type RequestedAmountShortfall,
    getRequestedAmountShortfall,
} from '../requestedAmountShortfallUtils';

export const getSellQuoteShortfall = (
    quote: SellFiatTrade,
    quotesRequest: SellFiatTradeQuoteRequest | undefined,
): RequestedAmountShortfall | null => {
    if (!quotesRequest) {
        return null;
    }

    if (quotesRequest.amountInCrypto) {
        return getRequestedAmountShortfall({
            requestedAmount: quotesRequest.cryptoStringAmount,
            quoteAmount: quote.cryptoStringAmount,
            cryptoId: quote.cryptoCurrency,
        });
    }

    return getRequestedAmountShortfall({
        requestedAmount: quotesRequest.fiatStringAmount,
        quoteAmount: quote.fiatStringAmount,
        fiatCurrency: mapFiatCurrencyCodeToBaseCurrencyCode(quote.fiatCurrency),
    });
};
