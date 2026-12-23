import { type Store } from '@reduxjs/toolkit';
import { type BuyTradeQuoteRequest } from 'invity-api';

import {
    type QueryClient,
    SILENT_QUERY_META,
    queryOptions,
    skipToken,
    tradingQueryKeys,
} from '@suite-common/react-query';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { deepEqual } from '@trezor/utils';

import { type BuyQuote, mapBuyQuote } from './buyQuote';
import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import {
    type BuyFormSelectorState,
    selectBuyFormAmountInput,
    selectBuyFormDebouncedQuotesRequest,
} from '../../forms/buy/buyFormSelectors';
import { type BuyFormDebouncedQuotesRequest, buyFormActions } from '../../forms/buy/buyFormSlice';
import { quotesReceived } from '../../forms/tradingFormsActions';
import { resolveTradeApiKey } from '../../thunks/common/setTradeApiKeyThunk';
import { tradeApi } from '../../tradeApi';
import { processBuyQuotes } from '../../utils/buy/processBuyQuotes';
import { getTradingCoinSymbolByCryptoId } from '../../utils/infoUtils';
import { ensureBuyCatalog } from '../catalogs/useBuyCatalogQuery';
import { ensureTradingInfoCatalog } from '../catalogs/useTradingInfoCatalogQuery';

const BUY_QUOTES_REFETCH_INTERVAL_MS = TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000;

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
    const state = store.getState();
    const amountInput = selectBuyFormAmountInput(state);

    // Set before every fetch, refreshes included: watching a trade sets the key of its own account.
    tradeApi.setApiKey(
        resolveTradeApiKey(
            selectAccountByKey(state, receiveAccountKey) ?? undefined,
            store.dispatch,
            store.getState,
        ),
    );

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
        retry: false,
        networkMode: 'always',
        meta: SILENT_QUERY_META,
        refetchInterval: query =>
            query.state.data?.length ? BUY_QUOTES_REFETCH_INTERVAL_MS : false,
        staleTime: BUY_QUOTES_REFETCH_INTERVAL_MS,
        gcTime: 0,
    });
