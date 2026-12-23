import { type SellFiatTrade, type SellFiatTradeQuoteRequest } from 'invity-api';

import { type TradingAmountLimitProps, type TradingSellType } from '../../types';
import { filterQuotesAccordingTags, tradingGetSuccessQuotes } from '../../utils';
import { withQuoteIds } from '../../utils/quoteIdsUtils';
import { sellUtils } from '../../utils/sell/sellUtils';

type GetSellQuotesAndAmountLimitsParams = {
    quotes: SellFiatTrade[];
    request: SellFiatTradeQuoteRequest;
    cryptoCurrencyLabel: string;
};

type SellQuotesAndAmountLimits = {
    quotes: SellFiatTrade[];
    amountLimits: TradingAmountLimitProps | undefined;
};

export const getSellQuotesAndAmountLimits = ({
    quotes,
    request,
    cryptoCurrencyLabel,
}: GetSellQuotesAndAmountLimitsParams): SellQuotesAndAmountLimits => {
    const amountLimits = sellUtils.getAmountLimits({
        request,
        quotes,
        currency: cryptoCurrencyLabel,
    });
    const quotesDefault = filterQuotesAccordingTags<TradingSellType>(quotes.map(withQuoteIds));

    return {
        quotes: tradingGetSuccessQuotes<TradingSellType>(quotesDefault),
        amountLimits,
    };
};
