import { useSelector } from 'react-redux';

import { TradingTokenMetadataProvider, usePrefetchTradingCatalogs } from '@suite-common/trading';
import { VStack } from '@suite-native/atoms';
import { Screen } from '@suite-native/navigation';
import { TradingEnvironmentWarning } from '@suite-native/trading-debug';
import { Footer } from '@suite-native/trading-provider-utils';
import { selectHasActiveTradingType, selectIsTradingEnabled } from '@suite-native/trading-state';

import { TRADING_KEYBOARD_TOOLBAR_HOST } from '../components/general/CryptoAmountKeyboardToolbar';
import { Header } from '../components/general/Header/Header';
import { HistoryButton } from '../components/general/HistoryButton';
import { LegalGatewayContextMessage } from '../components/general/LegalGatewayContextMessage';
import { TradingScreenHeader } from '../components/general/TradingScreenHeader';
import { TradingTabContent } from '../components/general/TradingTabContent';
import { TRADING_CONTENT_LAYOUT_TRANSITION } from '../constants';
import { useActiveTradingTypeReaction } from '../hooks/general/useActiveTradingTypeReaction';

const TradingScreenContent = () => {
    const hasActiveTradingType = useSelector(selectHasActiveTradingType);
    useActiveTradingTypeReaction();
    usePrefetchTradingCatalogs();

    if (!hasActiveTradingType) {
        return null;
    }

    return (
        <VStack spacing="sp16" flex={1}>
            <TradingEnvironmentWarning />
            <Header />
            <VStack spacing="sp16" paddingHorizontal="sp16" flex={1}>
                <TradingTabContent />
                <HistoryButton />
                <Footer />
            </VStack>
        </VStack>
    );
};

export const TradingScreen = () => {
    const isTradingEnabled = useSelector(selectIsTradingEnabled);

    if (!isTradingEnabled) {
        return null;
    }

    const content = (
        <Screen
            keyboardToolbarHostName={TRADING_KEYBOARD_TOOLBAR_HOST}
            noHorizontalPadding
            header={<TradingScreenHeader />}
            contentLayoutTransition={TRADING_CONTENT_LAYOUT_TRANSITION}
        >
            <TradingScreenContent />
            <LegalGatewayContextMessage marginVertical="sp16" marginHorizontal="sp16" />
        </Screen>
    );

    return <TradingTokenMetadataProvider>{content}</TradingTokenMetadataProvider>;
};
