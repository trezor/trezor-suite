import { type BuyTrade, type BuyTradeQuoteRequest } from 'invity-api';

import { buyUtils } from './buyUtils';
import { type TradingAmountLimitProps, type TradingBuyType } from '../../types';
import { filterQuotesAccordingTags, tradingGetSuccessQuotes } from '../../utils';
import { withQuoteIds } from '../quoteIdsUtils';

export type BuyQuotesResult = {
    quotes: BuyTrade[];
    amountLimits: TradingAmountLimitProps | undefined;
};

export type ProcessBuyQuotesParams = {
    quotes: BuyTrade[];
    request: BuyTradeQuoteRequest;
    cryptoCurrencyLabel: string;
};

export const processBuyQuotes = ({
    quotes,
    request,
    cryptoCurrencyLabel,
}: ProcessBuyQuotesParams): BuyQuotesResult => {
    const quotesDefault = filterQuotesAccordingTags<TradingBuyType>(quotes.map(withQuoteIds));

    return {
        quotes: tradingGetSuccessQuotes<TradingBuyType>(quotesDefault),
        amountLimits: buyUtils.getAmountLimits({
            request,
            quotes: quotesDefault,
            currency: cryptoCurrencyLabel,
        }),
    };
};
