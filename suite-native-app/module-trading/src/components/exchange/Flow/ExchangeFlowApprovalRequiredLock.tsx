import { HStack, Text } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';

export const ExchangeFlowApprovalRequiredLock = () => (
    <HStack spacing="sp4" alignItems="center">
        <Icon name="lock" size="medium" color="contentSecondary" />
        <Text variant="body-md" color="contentSecondary">
            <Translation id="moduleTrading.tradingExchangeFlowScreen.swapStep.approvalRequired" />
        </Text>
    </HStack>
);
