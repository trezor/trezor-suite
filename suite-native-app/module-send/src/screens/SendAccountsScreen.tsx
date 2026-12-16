import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { AccountsListWithFilter, type OnSelectAccount } from '@suite-native/accounts';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    Screen,
    type SendStackParamList,
    SendStackRoutes,
    type StackToStackCompositeNavigationProps,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

import { SendAssetAccountsList } from '../components/SendAssetAccountsList';

type NavigationProps = StackToStackCompositeNavigationProps<
    SendStackParamList,
    SendStackRoutes.SendAccounts,
    RootStackParamList
>;

export const SendAccountsScreen = () => {
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const { analytics } = useServices(injectNativeAnalytics);
    const navigation = useNavigation<NavigationProps>();
    const { params } = useRoute<RouteProp<SendStackParamList, SendStackRoutes.SendAccounts>>();
    const asset = params?.asset;

    const handleSelectAccount: OnSelectAccount = ({ account, hasAnyKnownTokens }) => {
        analytics.report({
            type: events.sendOptionsScreenEvent.name,
            payload: { option: 'account' },
        });

        if (hasAnyKnownTokens && asset === undefined) {
            navigation.navigate(RootStackRoutes.AccountOverview, {
                accountKey: account.key,
                flowType: 'send',
            });

            return;
        }

        navigation.navigate(SendStackRoutes.SendOutputs, {
            accountKey: account.key,
            tokenContract: asset?.tokenContract,
        });
    };

    const handleClose = () => {
        analytics.report({
            type: events.sendOptionsScreenEvent.name,
            payload: { option: 'close' },
        });
        navigateToInitialScreen();
    };

    const title = <Translation id="moduleSend.accountsList.title" />;

    return (
        <Screen isScrollable={false} noHorizontalPadding noBottomPadding hasBottomInset={false}>
            {asset ? (
                <SendAssetAccountsList
                    title={title}
                    networkSymbol={asset.networkSymbol}
                    tokenContract={asset.tokenContract}
                    onSelectAccount={handleSelectAccount}
                    closeAction={handleClose}
                />
            ) : (
                <AccountsListWithFilter
                    title={title}
                    onSelectAccount={handleSelectAccount}
                    closeActionType="close"
                    closeAction={handleClose}
                    networkFilterType="send"
                />
            )}
        </Screen>
    );
};
