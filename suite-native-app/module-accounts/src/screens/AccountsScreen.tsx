import { useMemo } from 'react';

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
    useHasSideBarLayout,
} from '@suite-native/navigation';

type ScreenNavigationProps = StackToStackCompositeScreenProps<
    AccountsStackParamList,
    AccountsStackRoutes.Accounts,
    RootStackParamList
>;

export const AccountsScreen = ({ navigation, route }: ScreenNavigationProps) => {
    const hasSideBarLayout = useHasSideBarLayout();
    const networksFilter = useMemo(
        () => route.params?.networksFilter ?? [],
        [route.params?.networksFilter],
    );

    const handleSelectAccount: OnSelectAccount = ({ account }) => {
        navigation.navigate(RootStackRoutes.AccountOverview, { accountKey: account.key });
    };

    return (
        <Screen
            header={<DeviceManagerScreenHeader />}
            isHeaderFloating={hasSideBarLayout}
            isScrollable={false}
            noHorizontalPadding
            noBottomPadding
            hasBottomInset={false}
        >
            <AccountsListWithFilter
                hasSectionHeaderWithSideBar
                title={<Translation id="moduleAccountManagement.accountsScreen.accountsTitle" />}
                onSelectAccount={handleSelectAccount}
                flowType="accounts"
                networksFilter={networksFilter}
                networkFilterType="accounts"
                noHeaderPaddingTop
            >
                <AccountsRediscoveryNeededWarning marginBottom="sp16" />
            </AccountsListWithFilter>
        </Screen>
    );
};
