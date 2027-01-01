import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectIsDeviceInViewOnlyMode, selectIsPortfolioTrackerDevice } from '@suite-common/device';
import {
    selectAreWatchOnlyAccountsEnabled,
    selectHasRunningDiscovery,
    selectIsWatchOnlyAccountTheOnlyOneToAdd,
} from '@suite-common/wallet-core';
import { ToolbarIconButton } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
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
    flowType: AddCoinFlowType;
    onPress?: () => void;
    testID?: string;
};

export const AddAccountButton = ({ flowType, onPress, testID }: AddAccountButtonProps) => {
    const { translate } = useTranslate();
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.AccountsImport>>();

    const hasDeviceDiscovery = useSelector(selectHasRunningDiscovery);
    const isSelectedDevicePortfolioTracker = useSelector(selectIsPortfolioTrackerDevice);
    const areWatchOnlyAccountsEnabled = useSelector(selectAreWatchOnlyAccountsEnabled);
    const isWatchOnlyAccountTheOnlyOneToAdd = useSelector(selectIsWatchOnlyAccountTheOnlyOneToAdd);
    const { showViewOnlyAddAccountAlert, showAddAccountKindAlert } = useAccountAlerts();
    const isDeviceInViewOnlyMode = useSelector(selectIsDeviceInViewOnlyMode);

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

        if (isWatchOnlyAccountTheOnlyOneToAdd) {
            navigateToImportScreen();
        } else if (areWatchOnlyAccountsEnabled) {
            showAddAccountKindAlert({
                onAddTrezorAccount: navigateToAddCoinAccount,
                onAddWatchOnlyAccount: navigateToImportScreen,
            });
        } else {
            navigateToAddCoinAccount();
        }
    };

    return (
        <ToolbarIconButton
            accessibilityLabel={translate('moduleAddAccounts.addCoinAccountScreen.title')}
            iconName="plus"
            onPress={handlePress}
            isLoading={hasDeviceDiscovery}
            isDisabled={hasDeviceDiscovery}
            testID={`${testID}/${isSelectedDevicePortfolioTracker ? 'import' : 'add'}`}
        />
    );
};
