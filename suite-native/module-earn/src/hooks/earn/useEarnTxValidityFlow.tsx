import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { isRejected } from '@reduxjs/toolkit';

import {
    type AccountsRootState,
    type SendRootState,
    selectAccountByKey,
    selectSendPrecomposedTx,
    sendFormActions,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import {
    type RootStackParamList,
    type RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { selectIsRegionRestricted } from '@suite-native/regions';
import {
    selectIsTransactionAlreadySigned,
    useTxValidityTimer,
} from '@suite-native/transaction-management';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useEarnReviewCancellationAnalytics } from './useEarnReviewCancellationAnalytics';
import { useEarnSelectedPrecomposedTransaction } from './useEarnSelectedPrecomposedTransaction';
import { useHandleEarnReviewError } from './useHandleEarnReviewError';
import { signStakeTransactionThunk } from '../../thunks/staking/stakingThunks';
import { type EarnFormDraftPrefix } from '../../types';

type NavigationProps = StackNavigationProps<RootStackParamList, RootStackRoutes>;

type UseEarnTxValidityFlowProps = {
    accountKey: AccountKey;
    stakeType: EarnFormDraftPrefix;
    revealConfirmOnTrezorSheet: () => void;
    isPushing: boolean;
};

export const useEarnTxValidityFlow = ({
    accountKey,
    stakeType,
    revealConfirmOnTrezorSheet,
    isPushing,
}: UseEarnTxValidityFlowProps) => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProps>();

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const precomposedTx = useSelector((state: SendRootState) => selectSendPrecomposedTx(state));
    const isTransactionAlreadySigned = useSelector(selectIsTransactionAlreadySigned);
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const precomposedTransaction = useEarnSelectedPrecomposedTransaction(stakeType, accountKey);

    const handleReviewError = useHandleEarnReviewError(navigation);
    const reportReviewCancellation = useEarnReviewCancellationAnalytics({
        networkSymbol: account?.symbol,
        txType: 'stake',
    });

    const handleRetry = useCallback(async () => {
        if (stakeType === 'stake' && isRegionRestricted) {
            navigation.pop();

            return;
        }

        if (!precomposedTransaction) return;

        const txToRetry = precomposedTransaction;

        TrezorConnect.cancel('tx-timeout');
        dispatch(sendFormActions.clearSignedTransactionData());
        revealConfirmOnTrezorSheet();

        const trySign = () =>
            dispatch(
                signStakeTransactionThunk({
                    accountKey,
                    stakeType,
                    precomposedTransaction: txToRetry,
                }),
            );

        let response = await trySign();

        // Retry once on transient cancel/re-sign errors, not on a bled `tx-timeout`
        if (isRejected(response)) {
            const transientErrorCode =
                response.payload && 'errorCode' in response.payload
                    ? response.payload.errorCode
                    : undefined;
            if (
                transientErrorCode === 'Device_InvalidState' ||
                transientErrorCode === 'Method_Interrupted'
            ) {
                response = await trySign();
            }
        }

        if (!isRejected(response)) return;

        handleReviewError(response.payload);
    }, [
        accountKey,
        stakeType,
        precomposedTransaction,
        dispatch,
        handleReviewError,
        isRegionRestricted,
        navigation,
        revealConfirmOnTrezorSheet,
    ]);

    const handleCancel = useCallback(() => {
        // POP also closes failed broadcasts, so record this explicit cancellation before popping.
        if (isTransactionAlreadySigned) reportReviewCancellation('GO_BACK');
        TrezorConnect.cancel('tx-timeout');
        navigation.pop();
    }, [isTransactionAlreadySigned, navigation, reportReviewCancellation]);

    const [reviewOpenedAt] = useState(() => Date.now());
    const precomposedTxTimestamp = precomposedTx?.createdTimestamp ?? 0;
    const isPrecomposedTxFromCurrentReview = precomposedTxTimestamp >= reviewOpenedAt;
    const createdTimestamp = isPrecomposedTxFromCurrentReview ? precomposedTxTimestamp : 0;

    return useTxValidityTimer({
        networkType: account?.networkType,
        createdTimestamp,
        isBroadcasting: isPushing,
        isTransactionAlreadySigned,
        onRetry: handleRetry,
        onCancel: handleCancel,
    });
};
