import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { AccountsListWithFilter, type OnSelectAccount } from '@suite-native/accounts';
import { DeviceManagerScreenHeader } from '@suite-native/device-manager';
import { AccountsRediscoveryNeededWarning } from '@suite-native/discovery';
import { Translation } from '@suite-native/intl';
import {
    type AccountsStackParamList,
    type AccountsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    Screen,
    type StackToStackCompositeScreenProps,
} from '@suite-native/navigation';
import { ScreenPerformanceRoot, useIsAccountsScreenReady } from '@suite-native/performance-metrics';

type ScreenNavigationProps = StackToStackCompositeScreenProps<
    AccountsStackParamList,
    AccountsStackRoutes.Accounts,
    RootStackParamList
>;

export const AccountsScreen = ({ navigation, route }: ScreenNavigationProps) => {
    const isScreenReady = useIsAccountsScreenReady();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const networksFilter = useMemo(
        () => route.params?.networksFilter ?? [],
        [route.params?.networksFilter],
    );

    const handleSelectAccount: OnSelectAccount = ({ account }) => {
        navigation.navigate(RootStackRoutes.AccountOverview, { accountKey: account.key });
    };

    return (
        <ScreenPerformanceRoot screen="accounts" isReady={isScreenReady}>
            <Screen
                header={<DeviceManagerScreenHeader deviceKey={selectedDeviceKey} />}
                isScrollable={false}
                noHorizontalPadding
                noBottomPadding
            >
                <AccountsListWithFilter
                    deviceKey={selectedDeviceKey}
                    title={
                        <Translation id="moduleAccountManagement.accountsScreen.accountsTitle" />
                    }
                    onSelectAccount={handleSelectAccount}
                    flowType="accounts"
                    networksFilter={networksFilter}
                    networkFilterType="accounts"
                    noHeaderPaddingTop
                >
                    <AccountsRediscoveryNeededWarning
                        deviceKey={selectedDeviceKey}
                        marginBottom="sp16"
                    />
                </AccountsListWithFilter>
            </Screen>
        </ScreenPerformanceRoot>
    );
};
