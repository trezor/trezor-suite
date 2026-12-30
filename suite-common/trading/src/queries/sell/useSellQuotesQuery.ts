import { useSelector, useStore } from 'react-redux';

import { keepPreviousData, useQuery } from '@suite-common/react-query';

import { type SellQuote } from './sellQuote';
import { getSellQuotesQueryOptions } from './sellQuotesQueryOptions';
import {
    type SellFormSelectorState,
    selectSellFormDebouncedQuotesRequest,
} from '../../forms/sell/sellFormSelectors';

export type UseSellQuotesQueryParams<TData> = {
    select?: (quotes: SellQuote[]) => TData;
};

export const useSellQuotesQuery = <TData = SellQuote[]>(
    params?: UseSellQuotesQueryParams<TData>,
) => {
    const store = useStore<SellFormSelectorState>();
    const debouncedQuotesRequest = useSelector(selectSellFormDebouncedQuotesRequest);

    const { data, dataUpdatedAt, isError, isFetching, isPending, isPlaceholderData, isSuccess } =
        useQuery({
            ...getSellQuotesQueryOptions({ debouncedQuotesRequest, store }),
            placeholderData: debouncedQuotesRequest ? keepPreviousData : undefined,
            select: params?.select,
        });

    return {
        data: isError ? undefined : data,
        dataUpdatedAt,
        isError,
        isFetching,
        isPending,
        isPlaceholderData,
        isSuccess,
    };
};
