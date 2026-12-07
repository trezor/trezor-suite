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
    useQuery({
        queryKey: priceChartQueryKeys
            .priceHistory(ticker.symbol, ticker.tokenAddress)
            ._ctx.chart(fiatCurrency, range).queryKey,
        queryFn: ({
            queryKey: [, , symbol, tokenAddress, , chartFiatCurrency, chartRange],
            signal,
        }) =>
            symbol
                ? fetchAssetPriceHistory(
                      {
                          ticker: { symbol, tokenAddress },
                          fiatCurrency: chartFiatCurrency,
                          range: chartRange,
                      },
                      signal,
                  )
                : null,
        staleTime: ASSET_PRICE_HISTORY_STALE_TIME_MS,
    });
