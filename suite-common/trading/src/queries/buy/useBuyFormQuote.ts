import { useSelector } from 'react-redux';

import { getBuyFormQuote } from './buyQuoteSelection';
import { useBuyQuotesQuery } from './useBuyQuotesQuery';
import {
    selectBuyFormAmountError,
    selectBuyFormChosenPaymentMethod,
    selectBuyFormChosenProvider,
    selectBuyFormDebouncedQuotesRequest,
    selectBuyFormIsDebouncingQuotes,
} from '../../forms/buy/buyFormSelectors';

/**
 * The buy quote the form continues with and the state of the quotes behind it. The quotes are loading
 * from the first change of the inputs, before the debounced request reaches the query.
 */
export const useBuyFormQuote = () => {
    const paymentMethod = useSelector(selectBuyFormChosenPaymentMethod);
    const provider = useSelector(selectBuyFormChosenProvider);
    const isDebouncing = useSelector(selectBuyFormIsDebouncingQuotes);
    const hasRequest = !!useSelector(selectBuyFormDebouncedQuotesRequest);
    const hasAmountError = !!useSelector(selectBuyFormAmountError);
    const {
        data: quote,
        isFetching,
        isPending,
        isPlaceholderData,
    } = useBuyQuotesQuery({
        select: quotes => getBuyFormQuote(quotes, { paymentMethod, provider }),
    });

    const isLoading = isDebouncing || isFetching;
    const isQuotePending = isDebouncing || (isFetching && (isPending || isPlaceholderData));
    const hasNoOffer = hasRequest && !isQuotePending && !quote && !hasAmountError;

    return { quote, isLoading, isQuotePending, hasNoOffer };
};
