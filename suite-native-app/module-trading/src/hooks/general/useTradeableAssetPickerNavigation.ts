import { useCallback } from 'react';

import { useNavigation } from '@react-navigation/native';

import {
    type AppTabsParamList,
    type AppTabsRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type TabToStackCompositeNavigationProp,
    type TradingStackParamList,
    TradingStackRoutes,
} from '@suite-native/navigation';

type TradeableAssetPickerTradingType =
    TradingStackParamList[TradingStackRoutes.TradingTradeableAsset]['tradingType'];

type NavigationProp = TabToStackCompositeNavigationProp<
    AppTabsParamList,
    AppTabsRoutes.Trading,
    RootStackParamList
>;

export const useTradeableAssetPickerNavigation = (tradingType: TradeableAssetPickerTradingType) => {
    const navigation = useNavigation<NavigationProp>();

    return useCallback(
        () =>
            navigation.navigate(RootStackRoutes.TradingStack, {
                screen: TradingStackRoutes.TradingTradeableAsset,
                params: { tradingType },
            }),
        [navigation, tradingType],
    );
};
