import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Translation } from '@suite-native/intl';
import {
    AppTabsRoutes,
    RootStackRoutes,
    Screen,
    ScreenHeader,
    type TradingStackRoutes,
} from '@suite-native/navigation';
import {
    selectBuyTradeableAssets,
    selectExchangeBuyTradeableAssets,
} from '@suite-native/trading-state';
import { type TradeableAsset, type TradingStackScreenProps } from '@suite-native/trading-types';

import { TradeableAssetList } from '../components/general/TradeableAssetList/TradeableAssetList';
import { useTradingTradeableAssetsFilteredData } from '../hooks/general/useTradingTradeableAssetsFilteredData';

export type TradingTradeableAssetScreenProps =
    TradingStackScreenProps<TradingStackRoutes.TradingTradeableAsset>;

type TradeableAssetScreenListProps = {
    deviceKey: DeviceKey | undefined;
    onAssetSelect: (asset: TradeableAsset) => void;
};

const BuyTradeableAssetList = ({ deviceKey, onAssetSelect }: TradeableAssetScreenListProps) => {
    const {
        filteredData,
        filterSymbol,
        filterValue,
        setFilterValue,
        setFilterSymbol,
        assetBalances,
    } = useTradingTradeableAssetsFilteredData(selectBuyTradeableAssets, deviceKey);

    return (
        <TradeableAssetList
            assets={filteredData}
            onAssetSelect={onAssetSelect}
            onFilterChange={setFilterValue}
            onSelectedNetworkFilter={setFilterSymbol}
            selectedNetworkFilter={filterSymbol}
            scrollResetKey={filterValue}
            assetBalances={assetBalances}
            testID="@trading/buy/receive-asset-screen"
        />
    );
};

const ExchangeTradeableAssetList = ({
    deviceKey,
    onAssetSelect,
}: TradeableAssetScreenListProps) => {
    const {
        filteredData,
        filterSymbol,
        filterValue,
        setFilterValue,
        setFilterSymbol,
        assetBalances,
    } = useTradingTradeableAssetsFilteredData(selectExchangeBuyTradeableAssets, deviceKey);

    return (
        <TradeableAssetList
            assets={filteredData}
            onAssetSelect={onAssetSelect}
            onFilterChange={setFilterValue}
            onSelectedNetworkFilter={setFilterSymbol}
            selectedNetworkFilter={filterSymbol}
            scrollResetKey={filterValue}
            assetBalances={assetBalances}
            testID="@trading/exchange/receive-asset-screen"
        />
    );
};

export const TradingTradeableAssetScreen = ({
    navigation,
    route,
}: TradingTradeableAssetScreenProps) => {
    const { tradingType } = route.params;
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const handleAssetSelect = useCallback(
        ({ cryptoId }: TradeableAsset) => {
            navigation.popTo(RootStackRoutes.AppTabs, {
                screen: AppTabsRoutes.Trading,
                params: {
                    tradingType,
                    selectedTradeableAssetCryptoId: cryptoId,
                },
            });
        },
        [navigation, tradingType],
    );

    return (
        <Screen
            header={
                <ScreenHeader
                    closeActionType="back"
                    title={<Translation id="moduleTrading.selectCoin.title" />}
                />
            }
            isScrollable={false}
            noBottomPadding
            noHorizontalPadding
            hasBottomInset={false}
        >
            {tradingType === 'buy' && (
                <BuyTradeableAssetList
                    deviceKey={selectedDeviceKey}
                    onAssetSelect={handleAssetSelect}
                />
            )}
            {tradingType === 'exchange' && (
                <ExchangeTradeableAssetList
                    deviceKey={selectedDeviceKey}
                    onAssetSelect={handleAssetSelect}
                />
            )}
        </Screen>
    );
};
