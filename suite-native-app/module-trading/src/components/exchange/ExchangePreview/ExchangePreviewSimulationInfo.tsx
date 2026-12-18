import { FadeIn } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import {
    hasEip712SignDataType,
    isCrossChainTrade,
    selectTradingExchangeSelectedQuote,
} from '@suite-common/trading';
import { AnimatedHStack, HStack, Loader, Text } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';

import { useDexExchangeTxSimulation } from '../../../hooks/exchange/useDexExchangeTxSimulation';

export const ExchangePreviewSimulationInfo = () => {
    const quote = useSelector(selectTradingExchangeSelectedQuote);

    const { isLoading, isEnabled, error } = useDexExchangeTxSimulation();

    const isCrossChain = isCrossChainTrade(quote?.send, quote?.receive);
    const isEip712Order = hasEip712SignDataType(quote);

    if (!isEnabled || error || isCrossChain || isEip712Order) {
        return null;
    }

    if (isLoading) {
        return (
            <HStack spacing="sp4">
                <Loader size="small" />
                <Text variant="body-sm">
                    <Translation id="moduleTrading.transactionSimulation.simulating" />
                </Text>
            </HStack>
        );
    }

    return (
        <AnimatedHStack spacing="sp4" alignItems="center" entering={FadeIn}>
            <Icon name="shieldCheck" size="medium" />
            <Text variant="body-sm">
                <Translation id="moduleTrading.transactionSimulation.title" />
            </Text>
        </AnimatedHStack>
    );
};
