import { createQueryKeys } from '@suite-common/react-query';
import type { TokenAddress } from '@suite-common/tokens';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { AssetPriceChartRange } from './config/assetPriceChartRange';
import { fetchAssetPriceHistory } from './services/fetchAssetPriceHistory';

export const priceChartQueryKeys = createQueryKeys('priceChart', {
    // The parent key is the prefix that refreshes every chart of one asset.
    priceHistory: (symbol: NetworkSymbol, tokenAddress: TokenAddress | undefined) => ({
        queryKey: [symbol, tokenAddress],
        contextQueries: {
            // eslint-disable-next-line @tanstack/query/exhaustive-deps -- symbol and tokenAddress are in the parent part of the composed key
            chart: (fiatCurrency: BaseCurrencyCode, range: AssetPriceChartRange) => ({
                queryKey: [fiatCurrency, range],
                queryFn: ({ signal }) =>
                    fetchAssetPriceHistory(
                        { ticker: { symbol, tokenAddress }, fiatCurrency, range },
                        signal,
                    ),
                staleTime: 5 * 60 * 1000,
            }),
        },
    }),
});
