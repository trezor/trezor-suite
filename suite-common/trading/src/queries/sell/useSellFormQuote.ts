import { useSelector } from 'react-redux';

import { getSellFormQuote } from './sellQuoteSelection';
import { useSellQuotesQuery } from './useSellQuotesQuery';
import {
    selectSellFormAmountError,
    selectSellFormChosenPaymentMethod,
    selectSellFormChosenProvider,
    selectSellFormDebouncedQuotesRequest,
    selectSellFormIsDebouncingQuotes,
} from '../../forms/sell/sellFormSelectors';

export const useSellFormQuote = () => {
    const paymentMethod = useSelector(selectSellFormChosenPaymentMethod);
    const provider = useSelector(selectSellFormChosenProvider);
    const isDebouncing = useSelector(selectSellFormIsDebouncingQuotes);
    const hasRequest = !!useSelector(selectSellFormDebouncedQuotesRequest);
    const hasAmountError = !!useSelector(selectSellFormAmountError);
    const { data: quote, isFetching } = useSellQuotesQuery({
        select: quotes => getSellFormQuote(quotes, { paymentMethod, provider }),
    });

    const isLoading = isDebouncing || isFetching;
    const hasNoOffer = hasRequest && !isLoading && !quote && !hasAmountError;

    return { quote, isLoading, hasNoOffer };
};
