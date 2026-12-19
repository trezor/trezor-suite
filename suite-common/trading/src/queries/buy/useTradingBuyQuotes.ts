import { useSelector, useStore } from 'react-redux';

import { type UseQueryOptions, useQuery } from '@suite-common/react-query';

import {
    type TradingBuyQuotesQueryKey,
    getTradingBuyQuotesQueryOptions,
} from './tradingBuyQuotesQueryOptions';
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

type BuyQuotesObserverOptions<TData> = Pick<
    UseQueryOptions<BuyQuotesResult, Error, TData, TradingBuyQuotesQueryKey>,
    'enabled' | 'select' | 'notifyOnChangeProps'
>;

const useBuyQuotesObserver = <TData = BuyQuotesResult>({
    select,
    ...options
}: BuyQuotesObserverOptions<TData>) => {
    const store = useStore<BuyFormSelectorState>();
    const debouncedQuotesRequest = useSelector(selectBuyFormDebouncedQuotesRequest);

    return useQuery({
        ...getTradingBuyQuotesQueryOptions({ debouncedQuotesRequest, store }),
        ...options,
        select,
    });
};

export const useTradingBuyQuotesRefresh = () => {
    useBuyQuotesObserver({
        notifyOnChangeProps: [],
    });
};

export type UseTradingBuyQuotesParams<TData> = {
    select?: (result: BuyQuotesResult) => TData;
};

export const useTradingBuyQuotes = <TData = BuyQuotesResult>(
    params?: UseTradingBuyQuotesParams<TData>,
) => useBuyQuotesObserver({ enabled: false, select: params?.select });

const selectQuotesPerPaymentMethod = ({ quotes }: BuyQuotesResult) =>
    getBuyQuotesPerPaymentMethod(quotes);

/**
 * The best buy quote of each payment method, as the payment method picker offers them.
 */
export const useTradingBuyQuotesPerPaymentMethod = () =>
    useTradingBuyQuotes({ select: selectQuotesPerPaymentMethod });

/**
 * One buy quote per provider for the payment method the form offers, as the provider picker lists them.
 */
export const useTradingBuyFormOfferQuotes = () => {
    const chosenPaymentMethod = useSelector(selectBuyFormChosenPaymentMethod);

    return useTradingBuyQuotes({
        select: ({ quotes }) =>
            getBuyFormOfferQuotes(quotes, getBuyFormPaymentMethod(quotes, chosenPaymentMethod)),
    });
};

/**
 * The buy quote the form continues with.
 */
export const useTradingBuyFormQuote = () => {
    const paymentMethod = useSelector(selectBuyFormChosenPaymentMethod);
    const provider = useSelector(selectBuyFormChosenProvider);

    return useTradingBuyQuotes({
        select: ({ quotes }) => getBuyFormQuote(quotes, { paymentMethod, provider }),
    });
};
