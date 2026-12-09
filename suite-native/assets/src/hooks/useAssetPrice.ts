import { useSelector } from 'react-redux';

import { type AssetsRootState, selectAssetTokenInfo } from '@suite-common/assets';
import { useQuery } from '@suite-common/react-query';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type BlockchainRootState,
    type FiatRatesRootState,
    selectActiveBackendType,
    selectBaseCurrency,
    selectCurrentFiatRateByKey,
    useMissingRateTickersQuery,
} from '@suite-common/wallet-core';
import {
    type BaseCurrencyAmount,
    type TickerId,
    asBaseCurrencyAmount,
} from '@suite-common/wallet-types';
import { getFiatRateKey, isErc4626, isTestnet } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { type HistoricalAssetPriceQueryData, assetsQueryKeys } from '../queryKeys';
import { getAssetTicker } from '../utils/getAssetTicker';

const NULL_HISTORICAL_ASSET_PRICE_QUERY_DATA: HistoricalAssetPriceQueryData = {
    weekAgoPrice: null,
    underlyingAssetContract: null,
};

const calculatePercentageChange = (currentPrice: BaseCurrencyAmount, previousPrice: number) =>
    previousPrice === 0 ? 0 : currentPrice.minus(previousPrice).dividedBy(previousPrice).toNumber();

export type UseAssetPriceParams = {
    networkSymbol?: NetworkSymbol | null;
    tokenContract?: TokenAddress;
    isErc4626Token?: boolean;
};

export const useAssetPrice = ({
    networkSymbol,
    tokenContract,
    isErc4626Token: providedIsErc4626Token,
}: UseAssetPriceParams) => {
    const fiatCurrencyCode = useSelector(selectBaseCurrency);
    const token = useSelector((state: AssetsRootState) =>
        networkSymbol ? selectAssetTokenInfo(state, networkSymbol, tokenContract) : null,
    );
    const isErc4626Token = providedIsErc4626Token ?? isErc4626(token);
    const backendType = useSelector((state: BlockchainRootState) =>
        networkSymbol ? selectActiveBackendType(state, networkSymbol) : undefined,
    );
    const fiatRateKey = networkSymbol
        ? getFiatRateKey(networkSymbol, fiatCurrencyCode, tokenContract)
        : null;
    const currentFiatRate = useSelector((state: FiatRatesRootState) =>
        fiatRateKey ? selectCurrentFiatRateByKey(state, fiatRateKey) : undefined,
    );
    const currentPrice =
        currentFiatRate?.rate === undefined
            ? null
            : asBaseCurrencyAmount(new BigNumber(currentFiatRate.rate));
    const missingRateTicker: TickerId | null =
        networkSymbol && currentFiatRate?.rate === undefined && !isTestnet(networkSymbol)
            ? getAssetTicker({ networkSymbol, tokenContract, isErc4626Token })
            : null;

    const missingRateQuery = useMissingRateTickersQuery({
        missingRateTickers: missingRateTicker ? [missingRateTicker] : [],
        baseCurrencyCode: fiatCurrencyCode,
    });

    const { data } = useQuery(
        assetsQueryKeys
            .assetPrice(networkSymbol ?? undefined, tokenContract)
            ._ctx.weekAgo(isErc4626Token, fiatCurrencyCode, backendType),
    );

    const { weekAgoPrice, underlyingAssetContract } =
        data ?? NULL_HISTORICAL_ASSET_PRICE_QUERY_DATA;

    const sevenDayValueChange =
        currentPrice !== null && weekAgoPrice !== null
            ? asBaseCurrencyAmount(currentPrice.minus(weekAgoPrice))
            : null;
    const sevenDayPercentageChange =
        currentPrice !== null && weekAgoPrice !== null
            ? calculatePercentageChange(currentPrice, weekAgoPrice)
            : null;

    return {
        price: currentPrice,
        sevenDayValueChange,
        sevenDayPercentageChange,
        isLoading: missingRateQuery.isFetching,
        underlyingAssetContract,
    };
};
