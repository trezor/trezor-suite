import { Platform, Pressable } from 'react-native';
import { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceKey } from '@suite-common/suite-types';
import { AnimatedBox, HStack, Text, buttonSizeToDimensionsMap } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import {
    type AppTabsParamList,
    type AppTabsRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type TabToStackCompositeNavigationProp,
    TradingStackRoutes,
} from '@suite-native/navigation';
import { selectActiveTradingType, selectIsAmountInputActive } from '@suite-native/trading-state';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { useMountedRecentlyFlag } from '../../hooks/general/useMountedRecentlyFlag';
import { useWatchAllTrades } from '../../hooks/general/useWatchAllTrades';

export type NavigationProps = TabToStackCompositeNavigationProp<
    AppTabsParamList,
    AppTabsRoutes.Trading,
    RootStackParamList
>;

type HistoryButtonProps = {
    deviceKey: DeviceKey | undefined;
};

const TRADE_HISTORY_BUTTON_TEST_ID = '@trading/history/button';

const buttonStyle = prepareNativeStyle(utils => ({
    ...buttonSizeToDimensionsMap.large,
    backgroundColor: utils.colors.surfaceFillSunken,
    borderColor: utils.colors.borderNeutral,
    borderWidth: utils.borders.widths.small,
    justifyContent: 'space-between',
    alignItems: 'center',
}));

const isAndroid = Platform.OS === 'android';

export const HistoryButton = ({ deviceKey }: HistoryButtonProps) => {
    const { applyStyle } = useNativeStyles();
    const navigation = useNavigation<NavigationProps>();
    const activeTradingType = useSelector(selectActiveTradingType);
    const isMountedRecently = useMountedRecentlyFlag(activeTradingType);

    const { totalTrades } = useWatchAllTrades(deviceKey);
    const shouldHideButton = useSelector(selectIsAmountInputActive);

    const handleOnPress = () =>
        navigation.navigate(RootStackRoutes.TradingStack, {
            screen: TradingStackRoutes.TradingHistory,
        });

    if (totalTrades === 0 || shouldHideButton) {
        return null;
    }

    return (
        <AnimatedBox
            key={isAndroid ? activeTradingType : undefined}
            entering={isMountedRecently && isAndroid ? undefined : FadeInDown}
            layout={isMountedRecently ? undefined : LinearTransition}
        >
            <Pressable onPress={handleOnPress} testID={TRADE_HISTORY_BUTTON_TEST_ID}>
                <HStack style={applyStyle(buttonStyle)}>
                    <Text variant="body-md" color="contentSecondary">
                        <Translation id="moduleTrading.tradeHistory.button.title" />
                    </Text>
                    <Icon name="caretCircleRight" color="contentSecondary" />
                </HStack>
            </Pressable>
        </AnimatedBox>
    );
};
