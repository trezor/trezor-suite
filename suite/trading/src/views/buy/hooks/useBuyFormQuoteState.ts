import { useSelector } from 'react-redux';

import {
    selectBuyFormDebouncedQuotesRequest,
    selectBuyFormIsDebouncingQuotes,
    useBuyFormQuote,
} from '@suite-common/trading';

import {
    type BuyFormReceiveSelectorState,
    selectBuyFormReceiveAddress,
} from '../state/buyFormReceiveSelectors';

/**
 * The buy quote the form continues with and the state of the quotes behind it. The quotes are loading
 * from the first change of the inputs, before the debounced request reaches the query.
 */
export const useBuyFormQuoteState = () => {
    const { data: quote, isFetching, isPaused } = useBuyFormQuote();
    const isDebouncing = useSelector(selectBuyFormIsDebouncingQuotes);
    const hasRequest = !!useSelector(selectBuyFormDebouncedQuotesRequest);
    const canUseExternalAddress = quote?.canUseExternalAddress ?? true;
    const receiveAddress = useSelector((state: BuyFormReceiveSelectorState) =>
        selectBuyFormReceiveAddress(state, canUseExternalAddress),
    );

    // Offline, keeps the skeletons because of isPaused.
    const isLoading = isDebouncing || isFetching || isPaused;

    return {
        quote,
        isLoading,
        hasNoOffer: hasRequest && !isLoading && !quote,
        canUseExternalAddress,
        receiveAddress,
    };
};
