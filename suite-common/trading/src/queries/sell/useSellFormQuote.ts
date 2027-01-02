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
    const {
        data: quote,
        dataUpdatedAt: quotesUpdatedAt,
        isFetching,
        isPending,
        isPlaceholderData,
        isSuccess,
    } = useSellQuotesQuery({
        select: quotes => getSellFormQuote(quotes, { paymentMethod, provider }),
    });

    const isLoading = isDebouncing || isFetching;
    const isQuotePending = isDebouncing || (isFetching && (isPending || isPlaceholderData));
    const hasNoOffer = hasRequest && !isQuotePending && !quote && !hasAmountError;

    return {
        quote,
        quotesUpdatedAt,
        isLoading,
        isQuotePending,
        hasNoOffer,
        areQuotesLoaded: isSuccess && !isPlaceholderData,
    };
};
