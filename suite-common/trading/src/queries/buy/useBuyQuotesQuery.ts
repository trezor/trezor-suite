import { useSelector, useStore } from 'react-redux';

import { useQuery } from '@suite-common/react-query';

import { getBuyQuotesQueryOptions } from './buyQuotesQueryOptions';
import {
    getBuyFormOfferQuotes,
    getBuyFormPaymentMethod,
    getBuyFormQuote,
    getBuyQuotesPerPaymentMethod,
} from '../../forms/buy/buyFormQuoteSelection';
import {
    type BuyFormSelectorState,
    selectBuyFormChosenPaymentMethod,
    selectBuyFormChosenProvider,
    selectBuyFormDebouncedQuotesRequest,
} from '../../forms/buy/buyFormSelectors';
import { type BuyQuotesResult } from '../../utils/buy/processBuyQuotes';

export type UseBuyQuotesQueryParams<TData> = {
    select?: (result: BuyQuotesResult) => TData;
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

const selectQuotesPerPaymentMethod = ({ quotes }: BuyQuotesResult) =>
    getBuyQuotesPerPaymentMethod(quotes);

/**
 * The best buy quote of each payment method, as the payment method picker offers them.
 */
export const useBuyQuotesPerPaymentMethod = () =>
    useBuyQuotesQuery({ select: selectQuotesPerPaymentMethod });

/**
 * One buy quote per provider for the payment method the form offers, as the provider picker lists them.
 */
export const useBuyFormOfferQuotes = () => {
    const chosenPaymentMethod = useSelector(selectBuyFormChosenPaymentMethod);

    return useBuyQuotesQuery({
        select: ({ quotes }) =>
            getBuyFormOfferQuotes(quotes, getBuyFormPaymentMethod(quotes, chosenPaymentMethod)),
    });
};

/**
 * The buy quote the form continues with.
 */
export const useBuyFormQuote = () => {
    const paymentMethod = useSelector(selectBuyFormChosenPaymentMethod);
    const provider = useSelector(selectBuyFormChosenProvider);

    return useBuyQuotesQuery({
        select: ({ quotes }) => getBuyFormQuote(quotes, { paymentMethod, provider }),
    });
};
