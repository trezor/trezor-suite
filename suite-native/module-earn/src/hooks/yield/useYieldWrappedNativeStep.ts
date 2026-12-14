import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useIsFocused, useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectDeviceKeyByStaticSessionId } from '@suite-common/device';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import {
    type ComposeYieldWrapErrorReason,
    type WrappedNativeFlowType,
    type YieldPositionFlowType,
    yieldActions,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useNavigateToInitialScreen } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useShowYieldTransactionFailureAlert } from './useShowYieldTransactionFailureAlert';
import { useYieldFormExitAnalytics } from './useYieldFlowAnalytics';
import { useYieldPendingTransaction } from './useYieldPendingTransaction';
import { useYieldPendingTransactionTracking } from './useYieldPendingTransactionTracking';
import { useYieldSession } from './useYieldSession';
import {
    type PreparedWrappedNativeTokenAction,
    useWrappedNativeTokenFees,
} from '../earn/useWrappedNativeTokenFees';
import { useWrappedNativeTokenForm } from '../earn/useWrappedNativeTokenForm';
import { useWrappedNativeTxSimulation } from '../earn/useWrappedNativeTxSimulation';

type UseYieldWrappedNativeStepParams = {
    account: Account | null;
    availableBalance: string;
    decimals: number;
    flowKey: string | null;
    flowType: YieldPositionFlowType;
    isDisabled: boolean;
    isWrappedNativeVault: boolean;
    onNavigateToReview: () => void;
    onSkipAnalytics: () => void;
    onSubmitAnalytics: () => void;
    onComposeError: (reason: ComposeYieldWrapErrorReason) => void;
    step: WrappedNativeFlowType;
    tokenSymbol: string;
    vault: YieldDtoV2 | null;
};

/** Wiring shared by the in-flow wrap (deposit) and unwrap (withdraw/redeem) step screens. */
export const useYieldWrappedNativeStep = ({
    account,
    availableBalance,
    decimals,
    flowKey,
    flowType,
    isDisabled,
    isWrappedNativeVault,
    onNavigateToReview,
    onSkipAnalytics,
    onSubmitAnalytics,
    onComposeError,
    step,
    tokenSymbol,
    vault,
}: UseYieldWrappedNativeStepParams) => {
    const { dispatch } = useServices(injectDispatch);
    const accountDeviceKey = useSelector((state: DeviceRootState) =>
        selectDeviceKeyByStaticSessionId(state, account?.deviceState),
    );
    const isFocused = useIsFocused();
    const navigation = useNavigation();
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const session = useYieldSession({
        flowKey,
        flowType,
        isWrappedNativeVault,
        shouldDisposeOnGoBack: true,
    });
    const isStepSessionReady = session?.step === step;

    const form = useWrappedNativeTokenForm({ availableBalance, decimals, tokenSymbol });
    const { amountValue } = form;
    const {
        formState: { isValid },
    } = form.form;

    const {
        displayedPendingTransaction,
        isSheetPresented,
        pendingBottomSheetRef,
        pendingModalProps,
        pendingTransaction,
    } = useYieldPendingTransaction({
        accountKey: account?.key,
        isFocused,
        pendingTransaction: session?.action.pendingTransaction,
        transactionType: step,
        vaultId: vault?.id,
    });
    const isStepPending = !!pendingTransaction;
    useYieldFormExitAnalytics({
        flowType,
        networkSymbol: account?.symbol,
        vaultId: vault?.id,
        isEnabled: !!account && !!flowKey,
        // Unwrap is optional and follows a completed withdrawal.
        isCompleted: step === 'unwrap' || session?.step === 'complete',
    });
    const isAmountReady = isValid && !!amountValue;
    const isFeeSectionDisplayed = isAmountReady && !isStepPending;

    const fees = useWrappedNativeTokenFees({
        account,
        amount: amountValue,
        flowType: step,
        isEnabled: isFeeSectionDisplayed && isStepSessionReady,
        onComposeError,
    });

    useShowYieldTransactionFailureAlert({
        error: session?.error,
        flowKey,
        flowType,
        isEnabled: isFocused,
    });

    useYieldPendingTransactionTracking({
        account,
        flowKey,
        flowType,
        withdrawOperation: session?.withdrawOperation,
        isScreenFocused: isFocused,
        pendingTransaction,
        vault,
    });

    const handleSkip = useCallback(() => {
        if (!flowKey || isStepPending) {
            return;
        }

        onSkipAnalytics();
        dispatch(yieldActions.resolveWrappedNativeStep({ flowType, flowKey, step }));
    }, [dispatch, flowKey, flowType, isStepPending, onSkipAnalytics, step]);

    const handleSimulationConfirmed = useCallback(
        (preparedAction: PreparedWrappedNativeTokenAction) => {
            if (!flowKey) {
                return;
            }

            dispatch(
                yieldActions.storeWrappedNativeReviewData({
                    flowType,
                    flowKey,
                    step,
                    amount: preparedAction.amount,
                    unsignedTransaction: preparedAction.unsignedTransaction,
                }),
            );
            onNavigateToReview();
        },
        [dispatch, flowKey, flowType, onNavigateToReview, step],
    );

    const simulation = useWrappedNativeTxSimulation({
        deviceKey: accountDeviceKey,
        amountValue,
        isDisabled,
        onConfirm: handleSimulationConfirmed,
        onSubmit: onSubmitAnalytics,
        preparedAction: fees.preparedAction,
    });

    const handleClose = useCallback(() => {
        const isStepRemovedByPopToTop = (navigation.getState()?.routes.length ?? 0) > 1;

        navigateToInitialScreen();

        if (!isStepRemovedByPopToTop || !flowKey || isStepPending) {
            return;
        }

        dispatch(yieldActions.disposeSession({ flowType, flowKey }));
    }, [dispatch, flowKey, flowType, isStepPending, navigateToInitialScreen, navigation]);

    return {
        amountValue,
        displayedPendingTransaction,
        fees,
        form,
        handleClose,
        handleSkip,
        isAmountReady,
        isFeeSectionDisplayed,
        isSheetPresented,
        isStepPending,
        isStepSessionReady,
        pendingBottomSheetRef,
        pendingModalProps,
        pendingTransaction,
        session,
        simulation,
    };
};
