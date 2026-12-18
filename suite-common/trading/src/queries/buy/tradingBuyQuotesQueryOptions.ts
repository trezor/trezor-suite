import { type Store } from '@reduxjs/toolkit';
import { type BuyTradeQuoteRequest } from 'invity-api';

import {
    type QueryClient,
    queryOptions,
    skipToken,
    tradingQueryKeys,
} from '@suite-common/react-query';
import { selectAccountByKey } from '@suite-common/wallet-core';

import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import {
    type BuyFormSelectorState,
    selectBuyFormAmountInput,
} from '../../forms/buy/buyFormSelectors';
import { type BuyFormDebouncedQuotesRequest } from '../../forms/buy/buyFormSlice';
import { quotesReceived } from '../../forms/tradingFormsActions';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { resolveTradeApiKey } from '../../thunks/common/setTradeApiKeyThunk';
import { tradeApi } from '../../tradeApi';
import { type BuyQuotesResult, processBuyQuotes } from '../../utils/buy/processBuyQuotes';
import { getCachedTradingCoinSymbol } from '../catalogs/useTradingInfoCatalogQuery';

const TRADING_BUY_QUOTES_REFETCH_INTERVAL_MS = TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000;

export const getTradingBuyQuotesQueryKey = (request: BuyTradeQuoteRequest | undefined) =>
    [...tradingQueryKeys.all(), 'quotes', 'buy', request] as const;

export type TradingBuyQuotesQueryKey = ReturnType<typeof getTradingBuyQuotesQueryKey>;

type FetchTradingBuyQuotesParams = BuyFormDebouncedQuotesRequest & {
    signal: AbortSignal;
    queryClient: QueryClient;
    store: Store<BuyFormSelectorState>;
};

const fetchTradingBuyQuotes = async ({
    request,
    receiveAccountKey,
    signal,
    queryClient,
    store,
}: FetchTradingBuyQuotesParams): Promise<BuyQuotesResult> => {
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

    const quotes = await tradeApi.fetchBuyQuotes(request, signal);
    const result = processBuyQuotes({
        quotes,
        request,
        cryptoCurrencyLabel:
            getCachedTradingCoinSymbol(queryClient, request.receiveCurrency) ??
            request.receiveCurrency,
    });

    // The amount validation of the form reads the limits from the trading state.
    store.dispatch(tradingBuyActions.setAmountLimits(result.amountLimits));
    store.dispatch(
        quotesReceived({ type: 'buy', count: result.quotes.length, input: amountInput }),
    );

    return result;
};

export type GetTradingBuyQuotesQueryOptionsParams = {
    debouncedQuotesRequest: BuyFormDebouncedQuotesRequest | undefined;
    store: Store<BuyFormSelectorState>;
};

/**
 * The buy quotes of a debounced request, refreshed while any quote is offered. Without a request the
 * query is skipped.
 */
export const getTradingBuyQuotesQueryOptions = ({
    debouncedQuotesRequest,
    store,
}: GetTradingBuyQuotesQueryOptionsParams) =>
    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- cache identity is the request body
    queryOptions({
        queryKey: getTradingBuyQuotesQueryKey(debouncedQuotesRequest?.request),
        queryFn: debouncedQuotesRequest
            ? ({ signal, client }) =>
                  fetchTradingBuyQuotes({
                      ...debouncedQuotesRequest,
                      signal,
                      queryClient: client,
                      store,
                  })
            : skipToken,
        retry: false,
        refetchInterval: query =>
            query.state.data?.quotes.length ? TRADING_BUY_QUOTES_REFETCH_INTERVAL_MS : false,
        staleTime: TRADING_BUY_QUOTES_REFETCH_INTERVAL_MS,
        gcTime: 0,
    });
