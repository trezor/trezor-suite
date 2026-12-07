import { createQueryKeys } from '@suite-common/react-query';
import type { TokenAddress } from '@suite-common/tokens';
import type { TickerId } from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import type { BackendType } from '@trezor/network-module-suite-common-types';

import type { AssetPriceChartRange } from './config/assetPriceChartRange';

export const priceChartQueryKeys = createQueryKeys('priceChart', {
    // The parent key is the prefix that refreshes both the chart and the price of one asset.
    priceHistory: (
        symbol: TickerId['symbol'] | undefined,
        tokenAddress: TokenAddress | undefined,
    ) => ({
        queryKey: [symbol, tokenAddress],
        contextQueries: {
            chart: (fiatCurrency: BaseCurrencyCode, range: AssetPriceChartRange) => [
                fiatCurrency,
                range,
            ],
            price: (
                isErc4626Token: boolean,
                fiatCurrency: BaseCurrencyCode,
                backendType: BackendType | undefined,
            ) => [isErc4626Token, fiatCurrency, backendType],
        },
    }),
});
