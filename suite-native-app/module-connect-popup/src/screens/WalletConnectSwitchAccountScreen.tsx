import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type WalletCoreCompoundRootState,
    selectAllAccountsToList,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import {
    getSessionNetworks,
    selectSessions,
    switchSelectedAccountThunk,
    walletConnectActions,
} from '@suite-common/walletconnect';
import { AccountsListItem } from '@suite-native/accounts';
import { Card, TitleHeader, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    type RootStackRoutes,
    Screen,
    ScreenHeader,
    type StackProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProps = StackProps<RootStackParamList, RootStackRoutes.WalletConnectSwitchAccount>;

export const WalletConnectSwitchAccountScreen = ({ route }: NavigationProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const navigation = useNavigation();
    const { dispatch } = useServices(injectDispatch);

    const { sessionTopic } = route.params;
    const sessions = useSelector(selectSessions);
    const session = sessions.find(s => s.topic === sessionTopic);
    const accounts = useSelector((state: WalletCoreCompoundRootState) =>
        selectAllAccountsToList(state, selectedDeviceKey),
    );
    const selectableAccounts = useMemo<Account[]>(
        () =>
            session
                ? getSessionNetworks(session)
                      .filter(network => network.status === 'active')
                      .flatMap(network =>
                          accounts.filter(account => account.symbol === network.symbol),
                      )
                : [],
        [accounts, session],
    );

    const handleSave = (account: Account) => {
        if (session) {
            dispatch(switchSelectedAccountThunk({ account, sessionTopic }));
            dispatch(
                walletConnectActions.saveSession({
                    ...session,
                    lastAccount: account,
                }),
            );
        }
        if (navigation.canGoBack()) {
            navigation.goBack();
        }
    };

    return (
        <Screen header={<ScreenHeader closeActionType="close" />}>
            <VStack spacing="sp24">
                <TitleHeader
                    title={<Translation id="moduleConnectPopup.walletConnect.switchAccount" />}
                />

                <Card noPadding>
                    {selectableAccounts.map(account => (
                        <AccountsListItem
                            key={account.key}
                            account={account}
                            onPress={() => handleSave(account)}
                        />
                    ))}
                </Card>
            </VStack>
        </Screen>
    );
};
