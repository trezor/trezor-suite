import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectIsDeviceInViewOnlyMode,
    selectIsPortfolioTrackerDevice,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { getNetwork } from '@suite-common/wallet-config';
import { Box, Button, Text, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { NoAccountSvg } from './NoAccountSvg';

type NoAccountsComponentProps = {
    symbol: NetworkSymbol;
    /** The device whose account list is empty. */
    deviceKey: DeviceKey | undefined;
    onActivateAccount: () => void;
};

const NoAccountDescription = ({
    isPortfolioTrackerDevice,
    isDeviceInViewOnlyMode,
}: {
    isPortfolioTrackerDevice: boolean;
    isDeviceInViewOnlyMode: boolean;
}) => {
    if (isPortfolioTrackerDevice) {
        return (
            <Translation id="moduleTrading.accountScreen.accountEmpty.portfolioTracker.description" />
        );
    }

    if (isDeviceInViewOnlyMode) {
        return <Translation id="moduleTrading.accountScreen.accountEmpty.viewOnly.description" />;
    }

    return (
        <Translation id="moduleTrading.accountScreen.accountEmpty.networkNotEnabled.noAccountDescription" />
    );
};

export const NoAccountsComponent = ({
    symbol,
    deviceKey,
    onActivateAccount,
}: NoAccountsComponentProps) => {
    const isDeviceInViewOnlyMode = useSelector((state: DeviceRootState) =>
        selectIsDeviceInViewOnlyMode(state, deviceKey),
    );
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, deviceKey),
    );

    const isActivationAvailable = !isDeviceInViewOnlyMode && !isPortfolioTrackerDevice;

    return (
        <VStack flex={1} justifyContent="space-between" paddingTop="sp32" spacing="sp32">
            <Box flex={1} justifyContent="center" alignItems="center">
                <NoAccountSvg />
            </Box>
            <VStack spacing="sp32">
                <VStack spacing="sp12">
                    <Text variant="headline-md">
                        <Translation id="moduleTrading.accountScreen.accountEmpty.title" />
                    </Text>
                    <Text variant="body-md" color="contentSecondary">
                        <NoAccountDescription
                            isPortfolioTrackerDevice={isPortfolioTrackerDevice}
                            isDeviceInViewOnlyMode={isDeviceInViewOnlyMode}
                        />
                    </Text>
                </VStack>
                {isActivationAvailable && (
                    <Button onPress={onActivateAccount}>
                        <Translation
                            id="moduleTrading.accountScreen.accountEmpty.activate"
                            values={{ network: getNetwork(symbol).name }}
                        />
                    </Button>
                )}
            </VStack>
        </VStack>
    );
};
