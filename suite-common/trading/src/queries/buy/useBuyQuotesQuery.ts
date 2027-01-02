import { useSelector, useStore } from 'react-redux';

import { keepPreviousData, useQuery } from '@suite-common/react-query';

import { type BuyQuote } from './buyQuote';
import { getBuyQuotesQueryOptions } from './buyQuotesQueryOptions';
import {
    type BuyFormSelectorState,
    selectBuyFormDebouncedQuotesRequest,
} from '../../forms/buy/buyFormSelectors';

export type UseBuyQuotesQueryParams<TData> = {
    select?: (quotes: BuyQuote[]) => TData;
};

export const useBuyQuotesQuery = <TData = BuyQuote[]>(params?: UseBuyQuotesQueryParams<TData>) => {
    const store = useStore<BuyFormSelectorState>();
    const debouncedQuotesRequest = useSelector(selectBuyFormDebouncedQuotesRequest);

    const { data, isError, isFetching, isPending, isPlaceholderData } = useQuery({
        ...getBuyQuotesQueryOptions({ debouncedQuotesRequest, store }),
        placeholderData: debouncedQuotesRequest ? keepPreviousData : undefined,
        select: params?.select,
    });

    return { data: isError ? undefined : data, isError, isFetching, isPending, isPlaceholderData };
};
