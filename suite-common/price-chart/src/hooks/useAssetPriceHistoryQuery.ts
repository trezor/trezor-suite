import { type UseQueryResult, useQuery } from '@suite-common/react-query';

import { priceChartQueryKeys } from '../queryKeys';
import {
    type AssetPricePoint,
    type FetchAssetPriceHistoryParams,
} from '../services/fetchAssetPriceHistory';

export const useAssetPriceHistoryQuery = ({
    ticker,
    fiatCurrency,
    range,
}: FetchAssetPriceHistoryParams): UseQueryResult<AssetPricePoint[] | null> =>
    useQuery(
        priceChartQueryKeys
            .priceHistory(ticker.symbol, ticker.tokenAddress)
            ._ctx.chart(fiatCurrency, range),
    );
