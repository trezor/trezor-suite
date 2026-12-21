import { useStore } from 'react-redux';

import { type BuyTradeQuoteRequest } from 'invity-api';

import {
    type QueryClient,
    SILENT_QUERY_META,
    type UseQueryResult,
    queryOptions,
    skipToken,
    tradingQueryKeys,
    useQueryClient,
} from '@suite-common/react-query';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';

import { type TradingBuyQuotesResult, mapBuyQuote } from './buyQuote';
import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import { type TradingRootState } from '../../reducers/tradingCommonReducer';
import { resolveTradeApiKey } from '../../thunks/common/setTradeApiKeyThunk';
import { tradeApi } from '../../tradeApi';
import { processBuyQuotes } from '../../utils/buy/processBuyQuotes';
import { getTradingCoinSymbolByCryptoId } from '../../utils/infoUtils';
import { getBuyCatalogQueryOptions } from '../catalogs/useBuyCatalogQuery';
import { getTradingInfoCatalogQueryOptions } from '../catalogs/useTradingInfoCatalogQuery';

const TRADING_BUY_QUOTES_REFETCH_INTERVAL_MS = TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000;

export type BuyQuotesRequest = BuyTradeQuoteRequest;

export type BuyQuotesParams = {
    request: BuyQuotesRequest;
    receiveAccountKey: AccountKey | undefined;
};

export const getBuyQuotesQueryKey = (params: BuyQuotesParams | undefined) =>
    [
        ...tradingQueryKeys.all(),
        'quotes',
        'buy',
        params?.request,
        params?.receiveAccountKey,
    ] as const;

export const getBuyQuotesQueryState = (queryClient: QueryClient, params: BuyQuotesParams) =>
    queryClient.getQueryState<TradingBuyQuotesResult>(getBuyQuotesQueryKey(params));

type BuyQuotesState = Pick<UseQueryResult, 'status' | 'fetchStatus'>;

export const areBuyQuotesReady = (query: BuyQuotesState | undefined) =>
    query?.status === 'success' && query.fetchStatus === 'idle';

export const useBuyQuotesQueryOptions = (
    params: BuyQuotesParams | undefined,
    debounceAmount?: (amount: string | undefined, signal: AbortSignal) => Promise<void> | undefined,
) => {
    const store = useStore<TradingRootState & AccountsRootState>();
    const queryClient = useQueryClient();

    const fetchQuotes = async (
        { request, receiveAccountKey }: BuyQuotesParams,
        signal: AbortSignal,
    ): Promise<TradingBuyQuotesResult> => {
        await debounceAmount?.(request.cryptoStringAmount ?? request.fiatStringAmount, signal);
        const account = selectAccountByKey(store.getState(), receiveAccountKey);
        const apiKey = resolveTradeApiKey(account ?? undefined, store.dispatch, store.getState);

        const [buyCatalog, infoCatalog] = await Promise.all([
            queryClient.ensureQueryData(getBuyCatalogQueryOptions()),
            queryClient.ensureQueryData(getTradingInfoCatalogQueryOptions()),
        ]);
        if (signal.aborted) {
            throw new Error('Buy quotes request cancelled');
        }
        const cryptoCurrencyLabel = getTradingCoinSymbolByCryptoId(
            infoCatalog.coins,
            request.receiveCurrency,
        );
        if (!cryptoCurrencyLabel) {
            throw new Error('Buy request currency missing from info catalog');
        }

        // Watching another trade can change the key while the catalogs load.
        tradeApi.setApiKey(apiKey);
        const response = await tradeApi.fetchBuyQuotes(request, signal);
        if (signal.aborted) {
            throw new Error('Buy quotes request cancelled');
        }
        const { quotes: successful, amountLimits } = processBuyQuotes({
            quotes: response,
            request,
            cryptoCurrencyLabel,
        });
        // TODO: Report rejected offers without payloads and distinguish an invalid response
        // from a genuine lack of offers when every successful quote fails validation.
        const quotes = successful
            .map(raw => mapBuyQuote({ raw, request, buyCatalog, infoCatalog }))
            .filter(quote => quote !== undefined);

        return { quotes, amountLimits };
    };

    return queryOptions({
        queryKey: getBuyQuotesQueryKey(params),
        queryFn: params ? ({ signal }) => fetchQuotes(params, signal) : skipToken,
        retry: false,
        meta: SILENT_QUERY_META,
        refetchInterval: query =>
            query.state.status === 'success' && query.state.data?.quotes.length
                ? TRADING_BUY_QUOTES_REFETCH_INTERVAL_MS
                : false,
        staleTime: TRADING_BUY_QUOTES_REFETCH_INTERVAL_MS,
        gcTime: 0,
    });
};
