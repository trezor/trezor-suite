import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type TradingTypeWithConcierge } from '@suite-common/trading';
import {
    type AppTabsParamList,
    type AppTabsRoutes,
    type RootStackParamList,
    type TabToStackCompositeNavigationProp,
} from '@suite-native/navigation';
import { selectActiveTradingType, tradingActions } from '@suite-native/trading-state';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProp = TabToStackCompositeNavigationProp<
    AppTabsParamList,
    AppTabsRoutes.Trading,
    RootStackParamList
>;

export const useTradingTabs = () => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProp>();
    const activeTab = useSelector(selectActiveTradingType);

    const setActiveTab = useCallback(
        (tab: TradingTypeWithConcierge) => {
            dispatch(tradingActions.setActiveTradingType(tab));

            navigation.setParams({
                ...(tab !== 'concierge' && { tradingType: tab }),
                selectedTradeableAssetCryptoId: undefined,
                selectedReceiveAccountKey: undefined,
            });
        },
        [dispatch, navigation],
    );

    return { activeTab, setActiveTab };
};
