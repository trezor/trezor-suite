import { type UseQueryResult, useQuery } from '@suite-common/react-query';

import { priceChartQueryKeys } from '../queryKeys';
import {
    type AssetPricePoint,
    type FetchAssetPriceHistoryParams,
    fetchAssetPriceHistory,
} from '../services/fetchAssetPriceHistory';

const ASSET_PRICE_HISTORY_STALE_TIME_MS = 5 * 60 * 1000;

export const useAssetPriceHistoryQuery = ({
    ticker,
    fiatCurrency,
    range,
}: FetchAssetPriceHistoryParams): UseQueryResult<AssetPricePoint[] | null> =>
    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- cache identity is ticker.symbol + ticker.tokenAddress + fiatCurrency + range, as before the typed keys; the queryFn passes the full ticker, whose protocols were never part of the key
    useQuery({
        queryKey: priceChartQueryKeys
            .priceHistory(ticker.symbol, ticker.tokenAddress)
            ._ctx.chart(fiatCurrency, range).queryKey,
        queryFn: ({ queryKey: [, , , , , chartFiatCurrency, chartRange], signal }) =>
            fetchAssetPriceHistory(
                { ticker, fiatCurrency: chartFiatCurrency, range: chartRange },
                signal,
            ),
        staleTime: ASSET_PRICE_HISTORY_STALE_TIME_MS,
    });
