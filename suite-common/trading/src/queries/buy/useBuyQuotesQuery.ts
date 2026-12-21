import { useSelector, useStore } from 'react-redux';

import { useQuery } from '@suite-common/react-query';

import { type BuyQuote } from './buyQuote';
import { getBuyQuotesQueryOptions } from './buyQuotesQueryOptions';
import {
    type BuyFormSelectorState,
    selectBuyFormDebouncedQuotesRequest,
} from '../../forms/buy/buyFormSelectors';
import { type BuyQuotesResult } from '../../utils/buy/processBuyQuotes';

export type UseBuyQuotesQueryParams<TData> = {
    select?: (quotes: BuyQuote[]) => TData;
};

export const useBuyQuotesQuery = <TData = BuyQuotesResult>(
    params?: UseBuyQuotesQueryParams<TData>,
) => {
    const store = useStore<BuyFormSelectorState>();
    const debouncedQuotesRequest = useSelector(selectBuyFormDebouncedQuotesRequest);

    return useQuery({
        ...getBuyQuotesQueryOptions({ debouncedQuotesRequest, store }),
        select: params?.select,
    });
};
