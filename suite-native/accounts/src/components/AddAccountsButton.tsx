import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsDeviceInViewOnlyMode,
    selectIsPortfolioTrackerDevice,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { IconButton } from '@suite-native/atoms';
import {
    AccountsImportStackRoutes,
    AddCoinAccountStackRoutes,
    type AddCoinFlowType,
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';

import { useAccountAlerts } from '../hooks/useAccountAlerts';

type AddAccountButtonProps = {
    deviceKey: DeviceKey | undefined;
    flowType: AddCoinFlowType;
    onPress?: () => void;
    testID?: string;
};

export const AddAccountButton = ({
    deviceKey,
    flowType,
    onPress,
    testID,
}: AddAccountButtonProps) => {
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.AccountsImport>>();

    const hasDeviceDiscovery = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );
    const isSelectedDevicePortfolioTracker = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, deviceKey),
    );
    const { showViewOnlyAddAccountAlert } = useAccountAlerts();
    const isDeviceInViewOnlyMode = useSelector((state: DeviceRootState) =>
        selectIsDeviceInViewOnlyMode(state, deviceKey),
    );

    const navigateToImportScreen = () => {
        navigation.navigate(RootStackRoutes.AccountsImport, {
            screen: AccountsImportStackRoutes.SelectNetwork,
        });
    };

    const navigateToAddCoinAccount = () => {
        if (isDeviceInViewOnlyMode) {
            showViewOnlyAddAccountAlert();

            return;
        }
        navigation.navigate(RootStackRoutes.AddCoinAccountStack, {
            screen: AddCoinAccountStackRoutes.AddCoinAccount,
            params: {
                flowType,
            },
        });
    };

    const handlePress = () => {
        onPress?.();

        if (isSelectedDevicePortfolioTracker) {
            navigateToImportScreen();
        } else {
            navigateToAddCoinAccount();
        }
    };

    return (
        <IconButton
            iconName="plus"
            size="medium"
            onPress={handlePress}
            intent="neutral"
            priority="secondary"
            isLoading={hasDeviceDiscovery}
            isDisabled={hasDeviceDiscovery}
            testID={`${testID}/${isSelectedDevicePortfolioTracker ? 'import' : 'add'}`}
        />
    );
};
