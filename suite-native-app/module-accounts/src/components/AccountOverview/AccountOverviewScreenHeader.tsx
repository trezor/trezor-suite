import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectAccountFiatBalance } from '@suite-common/assets';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { isAccountFailed } from '@suite-common/wallet-utils';
import { AccountLabel, type NativeAccountsRootState } from '@suite-native/accounts';
import { HStack, ToolbarIconButton, VStack } from '@suite-native/atoms';
import { BaseCurrencyAmountFormatter } from '@suite-native/formatters';
import { TokenIcon } from '@suite-native/icons';
import { useTranslate } from '@suite-native/intl';
import {
    AccountDetailStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    ScreenHeader,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { type AccountOverviewFlow } from './types';

type AccountOverviewNavigationProps = StackNavigationProps<
    RootStackParamList,
    RootStackRoutes.AccountOverview
>;

type AccountOverviewScreenHeaderProps = {
    accountKey: AccountKey;
    flowType?: AccountOverviewFlow;
};

type AccountOverviewScreenHeaderContentProps = Pick<AccountOverviewScreenHeaderProps, 'accountKey'>;

const headerContentStyle = prepareNativeStyle(() => ({ maxWidth: '100%' }));

const AccountOverviewScreenHeaderContent = ({
    accountKey,
}: AccountOverviewScreenHeaderContentProps) => {
    const { applyStyle } = useNativeStyles();
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const fiatBalance = useSelector((state: NativeAccountsRootState) =>
        selectAccountFiatBalance(state, accountKey),
    );

    if (!account) return null;

    return (
        <HStack alignItems="center" spacing="sp8" style={applyStyle(headerContentStyle)}>
            <TokenIcon tokenSymbol={account.symbol} networkSymbol={account.symbol} size="small" />
            <VStack spacing={0} flexShrink={1}>
                <AccountLabel
                    account={account}
                    variant="body-md-strong"
                    numberOfLines={1}
                    showAccountTypeBadge
                />
                {!isAccountFailed(account) && (
                    <BaseCurrencyAmountFormatter
                        value={fiatBalance}
                        variant="body-sm"
                        color="contentSecondary"
                    />
                )}
            </VStack>
        </HStack>
    );
};

export const AccountOverviewScreenHeader = ({
    accountKey,
    flowType,
}: AccountOverviewScreenHeaderProps) => {
    const navigation = useNavigation<AccountOverviewNavigationProps>();
    const { translate } = useTranslate();

    const handleSettingsNavigation = () => {
        navigation.navigate(RootStackRoutes.AccountDetailStack, {
            screen: AccountDetailStackRoutes.AccountSettings,
            params: { accountKey },
        });
    };

    return (
        <ScreenHeader
            customContent={<AccountOverviewScreenHeaderContent accountKey={accountKey} />}
            closeActionType={flowType === 'send' ? 'back' : 'close'}
            rightIcon={
                <ToolbarIconButton
                    iconName="gear"
                    accessibilityLabel={translate(
                        'moduleAccountManagement.accountSettingsScreen.title',
                    )}
                    onPress={handleSettingsNavigation}
                    testID="@account-overview/settings-button"
                />
            }
        />
    );
};
