import { type Store } from '@reduxjs/toolkit';
import { type BuyTradeQuoteRequest } from 'invity-api';

import {
    type QueryClient,
    queryOptions,
    skipToken,
    tradingQueryKeys,
} from '@suite-common/react-query';
import { deepEqual } from '@trezor/utils';

import { type BuyQuote, mapBuyQuote } from './buyQuote';
import {
    type BuyFormSelectorState,
    selectBuyFormAmountInput,
    selectBuyFormDebouncedQuotesRequest,
} from '../../forms/buy/buyFormSelectors';
import { type BuyFormDebouncedQuotesRequest, buyFormActions } from '../../forms/buy/buyFormSlice';
import { quotesReceived } from '../../forms/tradingFormsActions';
import { tradeApi } from '../../tradeApi';
import { processBuyQuotes } from '../../utils/buy/processBuyQuotes';
import { getTradingCoinSymbolByCryptoId } from '../../utils/infoUtils';
import { ensureBuyCatalog } from '../catalogs/useBuyCatalogQuery';
import { ensureTradingInfoCatalog } from '../catalogs/useTradingInfoCatalogQuery';
import {
    QUOTES_QUERY_CONFIG,
    getQuotesRefetchInterval,
    setQuotesTradeApiKey,
} from '../quotesQueryConfig';

export const getBuyQuotesQueryKey = (request: BuyTradeQuoteRequest | undefined) =>
    [...tradingQueryKeys.all(), 'quotes', 'buy', request] as const;

type FetchBuyQuotesParams = BuyFormDebouncedQuotesRequest & {
    signal: AbortSignal;
    queryClient: QueryClient;
    store: Store<BuyFormSelectorState>;
};

const fetchBuyQuotes = async ({
    request,
    receiveAccountKey,
    signal,
    queryClient,
    store,
}: FetchBuyQuotesParams): Promise<BuyQuote[]> => {
    const amountInput = selectBuyFormAmountInput(store.getState());

    setQuotesTradeApiKey(store, receiveAccountKey);

    const [rawQuotes, buyCatalog, infoCatalog] = await Promise.all([
        tradeApi.fetchBuyQuotes(request, signal),
        ensureBuyCatalog(queryClient),
        ensureTradingInfoCatalog(queryClient),
    ]);

    if (signal.aborted) {
        throw new Error('Buy quotes request was cancelled');
    }

    const { amountLimits, quotes: filteredQuotes } = processBuyQuotes({
        quotes: rawQuotes,
        request,
        cryptoCurrencyLabel:
            getTradingCoinSymbolByCryptoId(infoCatalog.coins, request.receiveCurrency) ??
            request.receiveCurrency,
    });

    const quotes: BuyQuote[] = filteredQuotes
        .map(raw => mapBuyQuote({ raw, buyCatalog, infoCatalog, request }))
        .filter(quote => quote !== undefined);

    if (deepEqual(selectBuyFormDebouncedQuotesRequest(store.getState())?.request, request)) {
        store.dispatch(buyFormActions.amountLimitsChanged(amountLimits));
        store.dispatch(quotesReceived({ type: 'buy', count: quotes.length, input: amountInput }));
    }

    return quotes;
};

export type GetBuyQuotesQueryOptionsParams = {
    debouncedQuotesRequest: BuyFormDebouncedQuotesRequest | undefined;
    store: Store<BuyFormSelectorState>;
};

/**
 * The buy quotes of a debounced request, refreshed while any quote is offered. Without a request the
 * query is skipped.
 */
export const getBuyQuotesQueryOptions = ({
    debouncedQuotesRequest,
    store,
}: GetBuyQuotesQueryOptionsParams) =>
    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- cache identity is the request body
    queryOptions({
        queryKey: getBuyQuotesQueryKey(debouncedQuotesRequest?.request),
        queryFn: debouncedQuotesRequest
            ? ({ signal, client }) =>
                  fetchBuyQuotes({
                      ...debouncedQuotesRequest,
                      signal,
                      queryClient: client,
                      store,
                  })
            : skipToken,
        ...QUOTES_QUERY_CONFIG,
        refetchInterval: query => getQuotesRefetchInterval(query.state.data),
    });
