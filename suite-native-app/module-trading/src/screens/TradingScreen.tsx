import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { TradingTokenMetadataProvider } from '@suite-common/trading';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { VStack } from '@suite-native/atoms';
import { RootStackRoutes, Screen, TradingStackRoutes } from '@suite-native/navigation';
import { TradingEnvironmentWarning } from '@suite-native/trading-debug';
import { Footer } from '@suite-native/trading-provider-utils';
import {
    selectHasActiveTradingType,
    selectIsTradingEnabled,
    selectTradeToBeOpened,
} from '@suite-native/trading-state';
import { useServices } from '@trezor/dependency-injection';

import { TRADING_KEYBOARD_TOOLBAR_HOST } from '../components/general/CryptoAmountKeyboardToolbar';
import { Header } from '../components/general/Header/Header';
import { HistoryButton, type NavigationProps } from '../components/general/HistoryButton';
import { LegalGatewayContextMessage } from '../components/general/LegalGatewayContextMessage';
import { TradingScreenHeader } from '../components/general/TradingScreenHeader';
import { TradingTabContent } from '../components/general/TradingTabContent';
import { TRADING_CONTENT_LAYOUT_TRANSITION } from '../constants';
import { useActiveTradingTypeReaction } from '../hooks/general/useActiveTradingTypeReaction';

type TradingScreenContentProps = {
    deviceKey: DeviceKey | undefined;
};

const TradingScreenContent = ({ deviceKey }: TradingScreenContentProps) => {
    const tradeToBeOpened = useSelector(selectTradeToBeOpened);
    const hasActiveTradingType = useSelector(selectHasActiveTradingType);
    const navigation = useNavigation<NavigationProps>();
    useActiveTradingTypeReaction();
    const { analytics } = useServices(injectNativeAnalytics);

    useEffect(() => {
        if (tradeToBeOpened) {
            analytics.report({
                type: events.tradingSuccessEvent.name,
                payload: { type: tradeToBeOpened.tradeType },
            });
            navigation.navigate(RootStackRoutes.TradingStack, {
                screen: TradingStackRoutes.TradingHistory,
            });
        }
    }, [tradeToBeOpened, navigation, analytics]);

    if (!hasActiveTradingType) {
        return null;
    }

    return (
        <VStack spacing="sp16" flex={1}>
            <TradingEnvironmentWarning />
            <Header />
            <VStack spacing="sp16" paddingHorizontal="sp16" flex={1}>
                <TradingTabContent deviceKey={deviceKey} />
                <HistoryButton deviceKey={deviceKey} />
                <Footer />
            </VStack>
        </VStack>
    );
};

export const TradingScreen = () => {
    const isTradingEnabled = useSelector(selectIsTradingEnabled);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    if (!isTradingEnabled) {
        return null;
    }

    const content = (
        <Screen
            keyboardToolbarHostName={TRADING_KEYBOARD_TOOLBAR_HOST}
            noHorizontalPadding
            header={<TradingScreenHeader deviceKey={selectedDeviceKey} />}
            contentLayoutTransition={TRADING_CONTENT_LAYOUT_TRANSITION}
        >
            <TradingScreenContent deviceKey={selectedDeviceKey} />
            <LegalGatewayContextMessage marginVertical="sp16" marginHorizontal="sp16" />
        </Screen>
    );

    return <TradingTokenMetadataProvider>{content}</TradingTokenMetadataProvider>;
};
