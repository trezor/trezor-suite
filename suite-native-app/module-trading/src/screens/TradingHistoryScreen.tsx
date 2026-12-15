import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader, TradingStackRoutes } from '@suite-native/navigation';
import { TradingHistory, TradingHistoryExportButton } from '@suite-native/trading-history';
import { type TradingStackNavigationProp } from '@suite-native/trading-types';

export const TradingHistoryScreen = () => {
    const navigation =
        useNavigation<TradingStackNavigationProp<TradingStackRoutes.TradingHistory>>();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const openTradeDetailScreen = useCallback(
        (orderId: string) => {
            navigation.navigate(TradingStackRoutes.TradingHistoryDetail, { orderId });
        },
        [navigation],
    );

    return (
        <Screen
            header={
                <ScreenHeader
                    title={<Translation id="moduleTrading.tradeHistory.list.title" />}
                    closeActionType="back"
                    rightIcon={<TradingHistoryExportButton deviceKey={selectedDeviceKey} />}
                />
            }
            isScrollable={false}
            noHorizontalPadding
            noBottomPadding
            hasBottomInset={false}
        >
            <TradingHistory
                deviceKey={selectedDeviceKey}
                onOpenTradeDetail={openTradeDetailScreen}
            />
        </Screen>
    );
};
