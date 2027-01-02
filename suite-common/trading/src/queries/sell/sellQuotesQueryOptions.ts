import { type Store } from '@reduxjs/toolkit';

import {
    type QueryClient,
    queryOptions,
    skipToken,
    tradingQueryKeys,
} from '@suite-common/react-query';
import { deepEqual } from '@trezor/utils';

import { type SellQuote, mapSellQuote } from './sellQuote';
import { getSellQuotesAndAmountLimits } from './sellQuotesResponse';
import {
    type SellFormSelectorState,
    selectSellFormAmountInput,
    selectSellFormDebouncedQuotesRequest,
} from '../../forms/sell/sellFormSelectors';
import {
    type SellFormDebouncedQuotesRequest,
    sellFormActions,
} from '../../forms/sell/sellFormSlice';
import { quotesReceived } from '../../forms/tradingFormsActions';
import { tradeApi } from '../../tradeApi';
import { getTradingCoinSymbolByCryptoId } from '../../utils/infoUtils';
import { ensureTradingInfoCatalog } from '../catalogs/useTradingInfoCatalogQuery';
import { ensureTradingSellCatalog } from '../catalogs/useTradingSellCatalogQuery';
import {
    QUOTES_QUERY_CONFIG,
    getQuotesRefetchInterval,
    setQuotesTradeApiKey,
} from '../quotesQueryConfig';

export const getSellQuotesQueryKey = (
    debouncedQuotesRequest: SellFormDebouncedQuotesRequest | undefined,
) =>
    [
        ...tradingQueryKeys.all(),
        'quotes',
        'sell',
        debouncedQuotesRequest?.accountKey,
        debouncedQuotesRequest?.request,
    ] as const;

type FetchSellQuotesParams = SellFormDebouncedQuotesRequest & {
    signal: AbortSignal;
    queryClient: QueryClient;
    store: Store<SellFormSelectorState>;
};

// TODO: the fetch repeats fetchBuyQuotes in buyQuotesQueryOptions. Share it together with the quotes
// listener once the sell form composes the transaction and fills Max (#36644, #36646).
const fetchSellQuotes = async ({
    request,
    accountKey,
    signal,
    queryClient,
    store,
}: FetchSellQuotesParams): Promise<SellQuote[]> => {
    const amountInput = selectSellFormAmountInput(store.getState());

    setQuotesTradeApiKey(store, accountKey);

    const [rawQuotes, sellCatalog, infoCatalog] = await Promise.all([
        tradeApi.fetchSellQuotes(request, signal),
        ensureTradingSellCatalog(queryClient),
        ensureTradingInfoCatalog(queryClient),
    ]);

    if (signal.aborted) {
        throw new Error('Sell quotes request was cancelled');
    }

    const { amountLimits, quotes: filteredQuotes } = getSellQuotesAndAmountLimits({
        quotes: rawQuotes,
        request,
        cryptoCurrencyLabel:
            getTradingCoinSymbolByCryptoId(infoCatalog.coins, request.cryptoCurrency) ??
            request.cryptoCurrency,
    });

    const quotes: SellQuote[] = filteredQuotes
        .map(raw => mapSellQuote({ raw, request, sellCatalog }))
        .filter(quote => quote !== undefined);

    if (deepEqual(selectSellFormDebouncedQuotesRequest(store.getState())?.request, request)) {
        store.dispatch(sellFormActions.amountLimitsChanged(amountLimits));
        store.dispatch(quotesReceived({ type: 'sell', count: quotes.length, input: amountInput }));
    }

    return quotes;
};

export type GetSellQuotesQueryOptionsParams = {
    debouncedQuotesRequest: SellFormDebouncedQuotesRequest | undefined;
    store: Store<SellFormSelectorState>;
};

export const getSellQuotesQueryOptions = ({
    debouncedQuotesRequest,
    store,
}: GetSellQuotesQueryOptionsParams) =>
    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- cache identity is the account and the request body
    queryOptions({
        queryKey: getSellQuotesQueryKey(debouncedQuotesRequest),
        queryFn: debouncedQuotesRequest
            ? ({ signal, client }) =>
                  fetchSellQuotes({
                      ...debouncedQuotesRequest,
                      signal,
                      queryClient: client,
                      store,
                  })
            : skipToken,
        ...QUOTES_QUERY_CONFIG,
        refetchInterval: query => getQuotesRefetchInterval(query.state.data),
    });
