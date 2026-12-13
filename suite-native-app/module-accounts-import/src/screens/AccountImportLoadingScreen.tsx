import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { selectBaseCurrency } from '@suite-common/wallet-core';
import { type SpinnerLoadingState } from '@suite-native/atoms';
import {
    type AccountsImportStackParamList,
    AccountsImportStackRoutes,
    type RootStackParamList,
    Screen,
    type StackToStackCompositeScreenProps,
    useInterceptNativeNavigation,
} from '@suite-native/navigation';
import { type AccountInfo } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { resolveAfter } from '@trezor/utils';

import { getAccountInfoThunk } from '../accountsImportThunks';
import { AccountImportLoader } from '../components/AccountImportLoader';
import { useShowImportError } from '../useShowImportError';

export const AccountImportLoadingScreen = ({
    navigation,
    route,
}: StackToStackCompositeScreenProps<
    AccountsImportStackParamList,
    AccountsImportStackRoutes.AccountImportLoading,
    RootStackParamList
>) => {
    const { xpubAddress, networkSymbol } = route.params;
    const { dispatch } = useServices(injectDispatch);
    const showImportError = useShowImportError(networkSymbol, navigation);
    const [accountInfo, setAccountInfo] = useState<AccountInfo | null>(null);
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const [error, setError] = useState<string>();
    const [accountInfoFetchResult, setAccountInfoFetchResult] =
        useState<SpinnerLoadingState>('idle');

    useInterceptNativeNavigation();

    const fetchAccountInfo = useCallback(async () => {
        try {
            const response = await dispatch(
                getAccountInfoThunk({ symbol: networkSymbol, baseCurrencyCode, xpubAddress }),
            ).unwrap();

            if (response) {
                setAccountInfo(response);
                setAccountInfoFetchResult('success');
            }
        } catch (response) {
            setError(response);
            setAccountInfoFetchResult('error');
        }
    }, [dispatch, baseCurrencyCode, networkSymbol, xpubAddress]);

    useEffect(() => {
        fetchAccountInfo();
    }, [fetchAccountInfo]);

    const handleResult = () => {
        if (error || !accountInfo) {
            const safelyShowImportError = async () => {
                // Delay displaying the error message to avoid freezing the app on iOS. If an error occurs too quickly during the
                // transition from ScanQRCodeModalScreen, the error modal won't appear, resulting in a frozen app.
                await resolveAfter(1000);
                showImportError(error, () => {
                    fetchAccountInfo();
                    handleResult();
                });
            };

            safelyShowImportError();
        } else {
            navigation.navigate(AccountsImportStackRoutes.AccountImportSummary, {
                accountInfo,
                networkSymbol,
            });
        }
    };

    return (
        <Screen isScrollable={false}>
            <AccountImportLoader loadingState={accountInfoFetchResult} onComplete={handleResult} />
        </Screen>
    );
};
