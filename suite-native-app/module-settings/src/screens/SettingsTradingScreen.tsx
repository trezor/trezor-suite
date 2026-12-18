import { useSelector } from 'react-redux';

import { selectDeviceHasTradingTrades } from '@suite-common/trading';
import { VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { DynamicScreenHeader, Screen, SettingsStackRoutes } from '@suite-native/navigation';
import { TradeHistoryExportCard } from '@suite-native/trading-history';
import { selectIsTradingResidenceSelectionAvailable } from '@suite-native/trading-shared';

import { AppSettingsCardWithIconLayout } from '../components/AppSettingsCardWithIconLayout';
import { useSettingsNavigateTo } from '../navigation/useSettingsNavigateTo';

export const SettingsTradingScreen = () => {
    const navigateTo = useSettingsNavigateTo();
    const isResidenceSelectionAvailable = useSelector(selectIsTradingResidenceSelectionAvailable);
    const hasTradingTrades = useSelector(selectDeviceHasTradingTrades);

    return (
        <Screen
            header={
                <DynamicScreenHeader
                    title={<Translation id="moduleSettings.items.general.trading.title" />}
                />
            }
        >
            <VStack spacing="sp16">
                {isResidenceSelectionAvailable && (
                    <AppSettingsCardWithIconLayout
                        title={<Translation id="moduleSettings.trading.residence" />}
                        icon="mapPin"
                        onPress={() => navigateTo(SettingsStackRoutes.SettingsTradingLocation)}
                        testID="@settings/trading/residence"
                    />
                )}
                {hasTradingTrades && <TradeHistoryExportCard />}
            </VStack>
        </Screen>
    );
};
