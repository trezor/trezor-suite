import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { selectHasDeviceAnySendAvailableAccount } from '@suite-native/accounts';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Button, HStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    SendStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

import { type HomeScreenRootState, selectAreTransferButtonsEnabled } from '../homescreenSelectors';
import { useReceiveNavigation } from '../useReceiveNavigation';

type TransferButtonProps = {
    deviceKey: DeviceKey | undefined;
    isDisabled: boolean;
};

const ReceiveButton = ({ deviceKey, isDisabled }: TransferButtonProps) => {
    const { isReceiveAvailable, navigateToReceive } = useReceiveNavigation(deviceKey);

    if (!isReceiveAvailable) return null;

    return (
        <Button
            flex={1}
            testID="@home/portfolio/receive-button"
            onPress={navigateToReceive}
            isDisabled={isDisabled}
            iconLeft="arrowDown"
        >
            <Translation id="moduleHome.buttons.receive" />
        </Button>
    );
};

export const SendButton = ({ deviceKey, isDisabled }: TransferButtonProps) => {
    const { analytics } = useServices(injectNativeAnalytics);
    const navigation = useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes>>();
    const hasDeviceAnySendAvailableAccount = useSelector(
        (state: AccountsRootState & DeviceRootState) =>
            selectHasDeviceAnySendAvailableAccount(state, deviceKey),
    );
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
            flex={1}
            testID="@home/portfolio/send-button"
            onPress={handleSend}
            isDisabled={isDisabled}
            iconLeft="arrowUp"
        >
            <Translation id="moduleHome.buttons.send" />
        </Button>
    );
};

type TransferButtonsProps = {
    deviceKey: DeviceKey | undefined;
};

export const TransferButtons = ({ deviceKey }: TransferButtonsProps) => {
    const areTransferButtonsEnabled = useSelector((state: HomeScreenRootState) =>
        selectAreTransferButtonsEnabled(state, deviceKey),
    );

    // Rendered disabled rather than hidden while loading, so the list below doesn't jump when discovery ends.
    return (
        <HStack spacing="sp16" justifyContent="space-between">
            <ReceiveButton deviceKey={deviceKey} isDisabled={!areTransferButtonsEnabled} />
            <SendButton deviceKey={deviceKey} isDisabled={!areTransferButtonsEnabled} />
        </HStack>
    );
};
