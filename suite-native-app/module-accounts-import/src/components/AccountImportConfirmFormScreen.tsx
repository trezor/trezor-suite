import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';

import { type DeviceRootState } from '@suite-common/device';
import {
    type TokenDefinitionsRootState,
    selectFilterKnownTokens,
} from '@suite-common/token-definitions';
import { type TokenAddress, type TokenSymbol } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    addWatchOnlyAccountThunk,
    getNextWatchOnlyAccountIndex,
    selectWatchOnlyWalletAccounts,
    selectWatchOnlyWalletThunk,
} from '@suite-common/wallet-core';
import { type AccountFormValues, useAccountLabelForm } from '@suite-native/accounts';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Box, Button, Text } from '@suite-native/atoms';
import { Form } from '@suite-native/forms';
import { Translation } from '@suite-native/intl';
import {
    type AccountsImportStackParamList,
    type AccountsImportStackRoutes,
    type RootStackParamList,
    type StackToStackCompositeNavigationProps,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';
import { type AccountInfo, type TokenInfo } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useShowImportError } from '../useShowImportError';
import { AccountImportOverview } from './AccountImportOverview';
import { AccountImportSummaryScreen } from './AccountImportSummaryScreen';
import { TokenInfoCard } from './TokenInfoCard';

type AccountImportConfirmFormScreenProps = {
    symbol: NetworkSymbol;
    accountInfo: AccountInfo;
};

type NavigationProp = StackToStackCompositeNavigationProps<
    AccountsImportStackParamList,
    AccountsImportStackRoutes.AccountImportLoading,
    RootStackParamList
>;

export const AccountImportConfirmFormScreen = ({
    symbol,
    accountInfo,
}: AccountImportConfirmFormScreenProps) => {
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const navigation = useNavigation<NavigationProp>();
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const showImportError = useShowImportError(symbol, navigation);

    const knownTokens = useSelector((state: TokenDefinitionsRootState) =>
        selectFilterKnownTokens(state, symbol, accountInfo.tokens ?? []),
    );

    const watchOnlyWalletAccounts = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectWatchOnlyWalletAccounts(state, symbol),
    );

    const nonEmptyTokens = knownTokens.filter(info => parseFloat(info.balance ?? '0') > 0);
    const nextAccountIndex = getNextWatchOnlyAccountIndex(watchOnlyWalletAccounts);
    const defaultAccountLabel = `${getNetwork(symbol).name} #${nextAccountIndex + 1}`;

    const form = useAccountLabelForm(defaultAccountLabel);
    const {
        handleSubmit,
        formState: { isValid },
    } = form;

    const handleImportAccount = handleSubmit(async ({ accountLabel }: AccountFormValues) => {
        try {
            await dispatch(
                addWatchOnlyAccountThunk({
                    accountInfo,
                    accountLabel,
                    symbol,
                }),
            ).unwrap();
            await dispatch(selectWatchOnlyWalletThunk());

            analytics.report({
                type: events.assetsSyncEvent.name,
                payload: {
                    assetSymbol: symbol,
                    tokenSymbols: nonEmptyTokens.map(token => token.symbol as TokenSymbol),
                    tokenAddresses: nonEmptyTokens.map(token => token.contract as TokenAddress),
                },
            });

            navigateToInitialScreen();
        } catch {
            showImportError();
        }
    });

    const renderItem = useCallback(
        ({ item }: { item: TokenInfo }) => (
            <Box marginBottom="sp12">
                <TokenInfoCard
                    symbol={symbol}
                    balance={item.balance}
                    contract={item.contract as TokenAddress}
                />
            </Box>
        ),
        [symbol],
    );

    return (
        <Form form={form}>
            <AccountImportSummaryScreen
                title={<Translation id="moduleAccountImport.summaryScreen.title.confirmToAdd" />}
                footer={
                    <Button
                        testID="@account-import/coin-synced/confirm-button"
                        onPress={() => handleImportAccount()}
                        isDisabled={!isValid}
                    >
                        <Translation id="generic.buttons.confirm" />
                    </Button>
                }
            >
                <AccountImportOverview
                    balance={accountInfo.balance}
                    symbol={symbol}
                    formControl={form.control}
                />
                {nonEmptyTokens.length > 0 && (
                    <FlashList
                        data={nonEmptyTokens}
                        renderItem={renderItem}
                        ListEmptyComponent={null}
                        ListHeaderComponent={
                            <Box marginTop="sp16" marginBottom="sp8">
                                <Text variant="headline-sm">
                                    <Translation id="moduleAccountImport.summaryScreen.tokens" />
                                </Text>
                            </Box>
                        }
                    />
                )}
            </AccountImportSummaryScreen>
        </Form>
    );
};
