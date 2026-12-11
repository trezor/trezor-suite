import { useCallback } from 'react';

import { Translation } from '@suite-native/intl';
import {
    AppTabsRoutes,
    RootStackRoutes,
    Screen,
    ScreenHeader,
    type TradingStackRoutes,
} from '@suite-native/navigation';
import { type TradeableAsset, type TradingStackScreenProps } from '@suite-native/trading-types';

import { TradeableAssetList } from '../components/general/TradeableAssetList/TradeableAssetList';
import { useSelectBuyTradeableAssets } from '../hooks/buy/useBuyCatalogSelectors';
import { useSelectExchangeBuyTradeableAssets } from '../hooks/exchange/useExchangeCatalogSelectors';
import { useTradingTradeableAssetsFilteredData } from '../hooks/general/useTradingTradeableAssetsFilteredData';

export type TradingTradeableAssetScreenProps =
    TradingStackScreenProps<TradingStackRoutes.TradingTradeableAsset>;

type TradeableAssetScreenListProps = {
    onAssetSelect: (asset: TradeableAsset) => void;
};

const BuyTradeableAssetList = ({ onAssetSelect }: TradeableAssetScreenListProps) => {
    const selectBuyAssets = useSelectBuyTradeableAssets();
    const {
        filteredData,
        filterSymbol,
        filterValue,
        setFilterValue,
        setFilterSymbol,
        assetBalances,
    } = useTradingTradeableAssetsFilteredData(selectBuyAssets);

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

const ExchangeTradeableAssetList = ({ onAssetSelect }: TradeableAssetScreenListProps) => {
    const selectExchangeBuyAssets = useSelectExchangeBuyTradeableAssets();
    const {
        filteredData,
        filterSymbol,
        filterValue,
        setFilterValue,
        setFilterSymbol,
        assetBalances,
    } = useTradingTradeableAssetsFilteredData(selectExchangeBuyAssets);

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
            {tradingType === 'buy' && <BuyTradeableAssetList onAssetSelect={handleAssetSelect} />}
            {tradingType === 'exchange' && (
                <ExchangeTradeableAssetList onAssetSelect={handleAssetSelect} />
            )}
        </Screen>
    );
};
