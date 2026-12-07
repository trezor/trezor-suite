import { useSelector } from 'react-redux';

import { selectAssetPriceChartRange } from '@suite/flags';
import { useAssetPriceHistoryQuery } from '@suite-common/price-chart';
import { type TokenAddress } from '@suite-common/tokens';
import { selectBaseCurrency } from '@suite-common/wallet-core';
import type { NetworkSymbol } from '@trezor/network-module-types';

type UseAssetPriceChartStateParams = {
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
};

export const useAssetPriceChartState = ({
    networkSymbol,
    tokenContract,
}: UseAssetPriceChartStateParams) => {
    const fiatCurrency = useSelector(selectBaseCurrency);
    const range = useSelector(selectAssetPriceChartRange);
    const {
        data: points,
        isLoading,
        isError,
        isFetching,
        refetch,
    } = useAssetPriceHistoryQuery({
        ticker: { symbol: networkSymbol, tokenAddress: tokenContract },
        fiatCurrency,
        range,
    });

    return {
        points,
        isLoading,
        isError,
        isFetching,
        refetch,
        isUnavailable: points === null,
        isEmpty: points?.length === 0,
    };
};
