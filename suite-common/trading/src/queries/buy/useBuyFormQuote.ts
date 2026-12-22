import { useSelector } from 'react-redux';

import { getBuyFormQuote } from './buyQuoteSelection';
import { useBuyQuotesQuery } from './useBuyQuotesQuery';
import {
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
    const {
        data: quote,
        isFetching,
        isPaused,
    } = useBuyQuotesQuery({
        select: quotes => getBuyFormQuote(quotes, { paymentMethod, provider }),
    });

    // Offline, keeps the skeletons because of isPaused.
    const isLoading = isDebouncing || isFetching || isPaused;
    const hasNoOffer = hasRequest && !isLoading && !quote;

    return { quote, isLoading, hasNoOffer };
};
