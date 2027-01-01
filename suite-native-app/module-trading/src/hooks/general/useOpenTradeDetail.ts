import { useCallback } from 'react';

import { CommonActions, useNavigation } from '@react-navigation/native';

import { type TradingType } from '@suite-common/trading';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { RootStackRoutes, TradingStackRoutes } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

type OpenTradeDetailParams = {
    orderId: string;
    tradingType: TradingType;
};

// The finished flow is swapped for the trade detail in a single action, because closing the flow
// first and opening the detail afterwards reveals the trading form in between.
// The parent stack is reset rather than the nested one, so the detail opens even if the user has
// left the flow before the trade got submitted.
export const useOpenTradeDetail = () => {
    const navigation = useNavigation();
    const { analytics } = useServices(injectNativeAnalytics);

    return useCallback(
        ({ orderId, tradingType }: OpenTradeDetailParams) => {
            analytics.report({
                type: events.tradingSuccessEvent.name,
                payload: { type: tradingType },
            });

            const tradeDetailRoute = {
                name: RootStackRoutes.TradingStack,
                state: {
                    index: 1,
                    routes: [
                        { name: TradingStackRoutes.TradingHistory },
                        { name: TradingStackRoutes.TradingHistoryDetail, params: { orderId } },
                    ],
                },
            };

            navigation.getParent()?.dispatch(state =>
                CommonActions.reset({
                    ...state,
                    index: 1,
                    routes: [...state.routes.slice(0, 1), tradeDetailRoute],
                }),
            );
        },
        [analytics, navigation],
    );
};
