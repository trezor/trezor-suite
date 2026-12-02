import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { useAtomValue } from 'jotai';

import {
    useAccountBalanceHistoryQuery,
    useAssetPriceHistoryQuery,
} from '@suite-common/price-chart';
import type { TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol, asNetworkSymbol } from '@suite-common/wallet-config';
import { selectBaseCurrency } from '@suite-common/wallet-core';
import { VStack } from '@suite-native/atoms';
import { type GraphPoint } from '@suite-native/react-native-graph';

import { AssetPriceChartRangeSelector } from './AssetPriceChartRangeSelector';
import { PriceChartBody } from './PriceChartBody';
import { assetPriceChartRangeAtom } from './assetPriceChartRangeAtom';
import {
    type AccountDescriptorsRootState,
    selectVisibleAccountDescriptorsByNetworkSymbol,
} from './selectors';

// Balance movements are fetched for Bitcoin first; other networks follow after verification.
const BALANCE_HISTORY_NETWORK_SYMBOLS: readonly NetworkSymbol[] = ['btc'].map(asNetworkSymbol);

const toUnixSeconds = (timestamp: number) => Math.floor(timestamp / 1000);

const NO_ACCOUNT_DESCRIPTORS: readonly string[] = [];

export type AssetPriceChartProps = {
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
};

export const AssetPriceChart = ({ networkSymbol, tokenContract }: AssetPriceChartProps) => {
    const fiatCurrency = useSelector(selectBaseCurrency);
    const range = useAtomValue(assetPriceChartRangeAtom);
    const { data, isLoading, isError } = useAssetPriceHistoryQuery({
        ticker: { symbol: networkSymbol, tokenAddress: tokenContract },
        fiatCurrency,
        range,
    });
    const points = useMemo<GraphPoint[]>(
        () =>
            data?.map(({ timestamp, price }) => ({ date: new Date(timestamp), value: price })) ??
            [],
        [data],
    );
    const accountDescriptors = useSelector((state: AccountDescriptorsRootState) =>
        selectVisibleAccountDescriptorsByNetworkSymbol(state, networkSymbol),
    );
    const hasBalanceHistory =
        tokenContract === undefined && BALANCE_HISTORY_NETWORK_SYMBOLS.includes(networkSymbol);
    // Bounded by the drawn price line, not `Date.now()`: same span, stable query key.
    const firstTimestamp = data?.at(0)?.timestamp;
    const lastTimestamp = data?.at(-1)?.timestamp;
    useAccountBalanceHistoryQuery({
        symbol: networkSymbol,
        descriptors: hasBalanceHistory ? accountDescriptors : NO_ACCOUNT_DESCRIPTORS,
        from: firstTimestamp === undefined ? undefined : toUnixSeconds(firstTimestamp),
        to: lastTimestamp === undefined ? undefined : toUnixSeconds(lastTimestamp),
    });

    if (data === null) {
        return null;
    }

    return (
        <VStack spacing="sp24" paddingTop="sp8" paddingBottom="sp12">
            <PriceChartBody
                points={points}
                isLoading={isLoading}
                isError={isError && data === undefined}
                isEmpty={data?.length === 0}
            />
            <AssetPriceChartRangeSelector />
        </VStack>
    );
};
