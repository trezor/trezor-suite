import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectHasDeviceAnySendAvailableAccount } from '@suite-native/accounts';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Button, Stack, useIsLargeTextScale } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    SendStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

import { selectAreTransferButtonsEnabled } from '../homescreenSelectors';
import { useReceiveNavigation } from '../useReceiveNavigation';

type TransferButtonProps = {
    isDisabled: boolean;
    isStacked: boolean;
};

const ReceiveButton = ({ isDisabled, isStacked }: TransferButtonProps) => {
    const { isReceiveAvailable, navigateToReceive } = useReceiveNavigation();

    if (!isReceiveAvailable) return null;

    return (
        <Button
            flex={isStacked ? undefined : 1}
            testID="@home/portfolio/receive-button"
            onPress={navigateToReceive}
            isDisabled={isDisabled}
            iconLeft="arrowDown"
        >
            <Translation id="moduleHome.buttons.receive" />
        </Button>
    );
};

export const SendButton = ({ isDisabled, isStacked }: TransferButtonProps) => {
    const { analytics } = useServices(injectNativeAnalytics);
    const navigation = useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes>>();
    const hasDeviceAnySendAvailableAccount = useSelector(selectHasDeviceAnySendAvailableAccount);
    const showSendButton = hasDeviceAnySendAvailableAccount;

    const handleSend = () => {
        analytics.report({
            type: events.sendFlowEnteredEvent.name,
            payload: { location: 'dashboard' },
        });
        navigation.navigate(RootStackRoutes.SendStack, {
            screen: SendStackRoutes.SendAccounts,
        });
    };

    if (!showSendButton) return null;

    return (
        <Button
            flex={isStacked ? undefined : 1}
            testID="@home/portfolio/send-button"
            onPress={handleSend}
            isDisabled={isDisabled}
            iconLeft="arrowUp"
        >
            <Translation id="moduleHome.buttons.send" />
        </Button>
    );
};

export const TransferButtons = () => {
    const isStacked = useIsLargeTextScale();
    const areTransferButtonsEnabled = useSelector(selectAreTransferButtonsEnabled);

    // Rendered disabled rather than hidden while loading, so the list below doesn't jump when discovery ends.
    return (
        <Stack orientation={isStacked ? 'vertical' : 'horizontal'} spacing="sp16">
            <ReceiveButton isDisabled={!areTransferButtonsEnabled} isStacked={isStacked} />
            <SendButton isDisabled={!areTransferButtonsEnabled} isStacked={isStacked} />
        </Stack>
    );
};
