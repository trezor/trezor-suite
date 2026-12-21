import { useSelector, useStore } from 'react-redux';

import { keepPreviousData, useQuery } from '@suite-common/react-query';

import { type BuyQuote } from './buyQuote';
import { getBuyFormQuote } from './buyQuoteSelection';
import { getBuyQuotesQueryOptions } from './buyQuotesQueryOptions';
import {
    type BuyFormSelectorState,
    selectBuyFormChosenPaymentMethod,
    selectBuyFormChosenProvider,
    selectBuyFormDebouncedQuotesRequest,
} from '../../forms/buy/buyFormSelectors';

export type UseBuyQuotesQueryParams<TData> = {
    select?: (quotes: BuyQuote[]) => TData;
};

/**
 * The buy quotes of the debounced form request. While a new request loads, the quotes of the previous
 * one stay; without a request there are none.
 */
export const useBuyQuotesQuery = <TData = BuyQuote[]>(params?: UseBuyQuotesQueryParams<TData>) => {
    const store = useStore<BuyFormSelectorState>();
    const debouncedQuotesRequest = useSelector(selectBuyFormDebouncedQuotesRequest);

    return useQuery({
        ...getBuyQuotesQueryOptions({ debouncedQuotesRequest, store }),
        placeholderData: debouncedQuotesRequest ? keepPreviousData : undefined,
        select: params?.select,
    });
};

/**
 * The buy quote the form continues with.
 */
export const useBuyFormQuote = () => {
    const paymentMethod = useSelector(selectBuyFormChosenPaymentMethod);
    const provider = useSelector(selectBuyFormChosenProvider);

    return useBuyQuotesQuery({
        select: quotes => getBuyFormQuote(quotes, { paymentMethod, provider }),
    });
};
