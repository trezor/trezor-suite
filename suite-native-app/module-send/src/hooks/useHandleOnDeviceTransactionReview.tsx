import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { isRejected } from '@reduxjs/toolkit';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type AccountsRootState,
    selectAccountNetworkSymbol,
    sendFormActions,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { useAlert } from '@suite-native/alerts';
import { Translation } from '@suite-native/intl';
import {
    AppTabsRoutes,
    AssetsStackRoutes,
    HomeStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type SendStackParamList,
    type SendStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { signTransactionNativeThunk } from '@suite-native/send';
import {
    type TransactionReviewOutputsState,
    selectIsTransactionReviewInProgress,
    useShowReviewCancellationAlert,
} from '@suite-native/transaction-management';
import { useServices } from '@trezor/dependency-injection';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useHandleCommonSignRejection } from './useHandleCommonSignRejection';

type NavigationProps = StackToStackCompositeNavigationProps<
    SendStackParamList,
    SendStackRoutes.SendOutputsReview,
    RootStackParamList
>;

type HandleOnDeviceTransactionReviewProps = {
    accountKey: AccountKey;
    tokenContract?: TokenAddress;
    transaction: GeneralPrecomposedTransactionFinal | null;
};

export const useHandleOnDeviceTransactionReview = ({
    accountKey,
    tokenContract,
    transaction,
}: HandleOnDeviceTransactionReviewProps) => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProps>();
    const { showAlert } = useAlert();
    const networkSymbol = useSelector((state: AccountsRootState) =>
        selectAccountNetworkSymbol(state, accountKey),
    );

    const showReviewCancellationAlert = useShowReviewCancellationAlert();
    const handleCommonSignRejection = useHandleCommonSignRejection({ accountKey, tokenContract });

    const isTransactionReviewInProgress = useSelector((state: TransactionReviewOutputsState) =>
        selectIsTransactionReviewInProgress(
            state,
            'send',
            accountKey,
            tokenContract,
            selectSelectedDeviceKey(state),
        ),
    );

    useEffect(() => {
        const unsubscribe = navigation.addListener('beforeRemove', e => {
            // Ask user to confirm if they want to leave the screen and cancel the review.
            if (e.data.action.type === 'GO_BACK' && isTransactionReviewInProgress) {
                e.preventDefault();
                showReviewCancellationAlert();

                return;
            }

            // Delete canceled transaction review state leftovers.
            dispatch(sendFormActions.discardTransaction());
        });

        return unsubscribe;
    }, [navigation, isTransactionReviewInProgress, showReviewCancellationAlert, dispatch]);

    const handleOnDeviceTransactionReview = useCallback(async () => {
        if (!transaction) {
            return;
        }

        const response = await dispatch(
            signTransactionNativeThunk({
                accountKey,
                tokenContract,
                feeLevel: transaction,
            }),
        );

        if (isRejected(response)) {
            if (response.payload?.error === 'sign-transaction-timeout') {
                return;
            }

            if (handleCommonSignRejection(response.payload)) {
                return;
            }

            const errorCode = response.payload?.errorCode;

            if (
                errorCode === 'Device_InvalidState' || // Incorrect Passphrase submitted.
                errorCode === 'Method_Interrupted' // Passphrase modal closed.
            ) {
                showAlert({
                    title: <Translation id="modulePassphrase.featureAuthorizationError" />,
                    pictogramVariant: 'critical',
                    primaryButtonTitle: <Translation id="generic.buttons.close" />,
                    primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
                });

                return;
            }

            if (!networkSymbol) {
                navigation.popTo(RootStackRoutes.AppTabs, {
                    screen: AppTabsRoutes.HomeStack,
                    params: { screen: HomeStackRoutes.Home },
                });

                return;
            }

            navigation.navigate(RootStackRoutes.AssetsStack, {
                screen: AssetsStackRoutes.AssetDetail,
                params: { networkSymbol, tokenContract },
            });
        }
    }, [
        accountKey,
        tokenContract,
        transaction,
        navigation,
        networkSymbol,
        handleCommonSignRejection,
        dispatch,
        showAlert,
    ]);

    return handleOnDeviceTransactionReview;
};
