import { fetchErc4626UnderlyingAsset } from '@suite-common/fiat-services';
import { SILENT_QUERY_META, createQueryKeys, skipToken } from '@suite-common/react-query';
import type { TokenAddress } from '@suite-common/tokens';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import type { BackendType } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import type { BigNumber } from '@trezor/utils';

import { fetchLastWeekAssetPrice } from './utils/fetchLastWeekAssetPrice';

const WEEK_AGO_PRICE_REFRESH_INTERVAL = 60 * 60 * 1000;

export type HistoricalAssetPriceQueryData = {
    weekAgoPrice: number | null;
    underlyingAssetContract: TokenAddress | null;
};

const toVaultSharePrice = (rate: number | undefined, exchangeRate: BigNumber) =>
    rate === undefined ? undefined : exchangeRate.multipliedBy(rate).toNumber();

export const assetsQueryKeys = createQueryKeys('assets', {
    // The parent key is the prefix that refreshes every price query of one asset.
    assetPrice: (symbol: NetworkSymbol | undefined, tokenAddress: TokenAddress | undefined) => ({
        queryKey: [symbol, tokenAddress],
        contextQueries: {
            weekAgo: (
                isErc4626Token: boolean,
                fiatCurrency: BaseCurrencyCode,
                backendType: BackendType | undefined,
                // eslint-disable-next-line @tanstack/query/exhaustive-deps -- symbol and tokenAddress are in the parent key
            ) => ({
                queryKey: [isErc4626Token, fiatCurrency, backendType],
                queryFn: symbol
                    ? async (): Promise<HistoricalAssetPriceQueryData> => {
                          // Rate providers have no tickers for ERC4626 vault share tokens, so fetch
                          // the historical rate of the underlying asset and scale it by the current
                          // vault exchange rate. Historical share-to-asset ratios are not available.
                          const underlyingAsset =
                              isErc4626Token && tokenAddress
                                  ? await fetchErc4626UnderlyingAsset({
                                        coin: symbol,
                                        contract: tokenAddress,
                                    })
                                  : null;

                          const weekAgoFiatRate = await fetchLastWeekAssetPrice({
                              networkSymbol: symbol,
                              tokenContract: underlyingAsset?.contract ?? tokenAddress,
                              fiatCurrencyCode: fiatCurrency,
                              backendType,
                          });
                          const weekAgoPrice = underlyingAsset
                              ? toVaultSharePrice(weekAgoFiatRate, underlyingAsset.exchangeRate)
                              : weekAgoFiatRate;

                          return {
                              weekAgoPrice: weekAgoPrice ?? null,
                              underlyingAssetContract: underlyingAsset?.contract ?? null,
                          };
                      }
                    : skipToken,
                refetchInterval: WEEK_AGO_PRICE_REFRESH_INTERVAL,
                // The screen just hides a missing seven day change, so a failed fetch is not worth
                // logging.
                meta: SILENT_QUERY_META,
            }),
        },
    }),
});
