import { useCallback, useEffect } from 'react';

import { type RouteProp, StackActions, useNavigation, useRoute } from '@react-navigation/native';

import { getNetwork } from '@suite-common/wallet-config';
import {
    type YieldDepositErrorReason,
    getYieldNativeFeeStatus,
    yieldActions,
} from '@suite-common/wallet-core';
import { getApyBreakdown } from '@suite-common/wallet-utils';
import {
    type StackNavigationProps,
    type YieldStackParamList,
    YieldStackRoutes,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { isYieldApprovalAllowanceUnlimited } from '../../../utils/yield/yieldApprovalUtils';
import { useRefreshYieldDepositAllowanceOnIdle } from '../useRefreshYieldDepositAllowanceOnIdle';
import { useReturnToYieldDepositWrapStep } from '../useReturnToYieldDepositWrapStep';
import { useYieldCurrencyToggleAnalytics } from '../useYieldCurrencyToggleAnalytics';
import { useYieldDepositFees } from '../useYieldDepositFees';
import { useYieldDepositForm } from '../useYieldDepositForm';
import { useYieldDepositGasReserve } from '../useYieldDepositGasReserve';
import { useYieldDepositSubmit } from '../useYieldDepositSubmit';
import { useYieldFlowAnalytics, useYieldFormExitAnalytics } from '../useYieldFlowAnalytics';
import { useYieldPendingTransaction } from '../useYieldPendingTransaction';
import { useYieldPendingTransactionTracking } from '../useYieldPendingTransactionTracking';
import { useYieldFlowScreenBase } from './useYieldFlowScreenBase';
import { useYieldTxSimulationSheet } from './useYieldTxSimulationSheet';

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldDeposit>;
type NavigationProps = StackNavigationProps<YieldStackParamList, YieldStackRoutes.YieldDeposit>;

export const useYieldDepositController = () => {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation<NavigationProps>();
    const { dispatch } = useServices(injectDispatch);
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const { isFocused, messageSystem, session, yieldFlowData } = useYieldFlowScreenBase({
        flowType: 'deposit',
        routeParams: route.params,
    });
    const { account, flowData, flowKey, token, tokenSymbol } = yieldFlowData;

    const { reportDeposit, reportInteraction } = useYieldFlowAnalytics({
        networkSymbol: account?.symbol,
        vaultId: yieldFlowData.vault?.id,
    });

    useYieldFormExitAnalytics({
        flowType: 'deposit',
        networkSymbol: account?.symbol,
        vaultId: yieldFlowData.vault?.id,
        isEnabled: yieldFlowData.resolutionStatus === 'resolved',
        isCompleted: session?.step === 'complete',
    });

    const allowanceAmount = session?.approval.allowanceAmount;
    const allowanceStatus = session?.approval.allowanceStatus;
    const {
        displayedPendingTransaction,
        isSheetPresented,
        pendingBottomSheetRef,
        pendingModalProps,
        pendingTransaction: actionPendingTransaction,
    } = useYieldPendingTransaction({
        accountKey: account?.key,
        isFocused,
        pendingTransaction: session?.action.pendingTransaction,
        transactionType: 'deposit',
        vaultId: yieldFlowData.vault?.id,
    });
    const isDepositPending = !!actionPendingTransaction;
    const isActionSubmitting = session?.action.isSubmitting ?? false;
    const isApprovedAmountUnlimited = isYieldApprovalAllowanceUnlimited({ session, token });
    const isAllowanceLoaded = allowanceStatus === 'loaded';
    const isDepositSessionReady = session?.step === 'action';
    const depositForm = useYieldDepositForm({
        defaultAmount: session?.action.amount,
        token,
        tokenSymbol,
        wrappedAmount: session?.result.wrappedAmount,
    });
    const { amountValue, availableBalance, form, handleMaxPress } = depositForm;
    const {
        formState: { isValid },
    } = form;

    const isApprovalInsufficient =
        isAllowanceLoaded &&
        !!amountValue &&
        !isApprovedAmountUnlimited &&
        new BigNumber(amountValue).gt(allowanceAmount ?? '0');
    const isDepositAmountReady = isValid && !!amountValue;

    const gasReserve = useYieldDepositGasReserve({
        account,
        isWrappedNativeVault: yieldFlowData.isWrappedNativeVault,
        tokenContractAddress: token?.contractAddress,
        flowKey,
    });

    const nativeFeeStatus = getYieldNativeFeeStatus({
        nativeBalance: account?.formattedBalance ?? '0',
        reserve: gasReserve,
        isWrapStep: false,
        isWrappedNativeVault: yieldFlowData.isWrappedNativeVault,
    });

    const canContinueDepositFlow =
        isDepositSessionReady &&
        isAllowanceLoaded &&
        isDepositAmountReady &&
        !isDepositPending &&
        !isActionSubmitting;
    const canPrepareDepositFee = canContinueDepositFlow && !isApprovalInsufficient;

    const onComposeError = useCallback(
        (errorMessage: YieldDepositErrorReason) =>
            reportDeposit({ action: 'continue', type: 'error', errorMessage }),
        [reportDeposit],
    );
    const depositFee = useYieldDepositFees({
        amount: amountValue,
        flowData,
        flowKey,
        isEnabled: canPrepareDepositFee,
        onComposeError,
    });
    const isSubmitDisabled =
        !canContinueDepositFlow ||
        isApprovalInsufficient ||
        !depositFee.isDepositFeeReady ||
        messageSystem.isDisabled;

    useYieldPendingTransactionTracking({
        account,
        flowKey,
        flowType: 'deposit',
        pendingTransaction: actionPendingTransaction,
        vault: yieldFlowData.vault,
    });

    useRefreshYieldDepositAllowanceOnIdle({
        allowanceStatus,
        yieldFlowData,
    });

    const returnToWrapStep = useReturnToYieldDepositWrapStep({
        flowKey,
        routeParams: route.params,
    });

    useEffect(() => {
        // Wait for sheet dismissal to avoid a Fabric crash (see useYieldPendingSheet).
        if (isSheetPresented) {
            return;
        }

        if (session?.step === 'complete') {
            navigation.replace(YieldStackRoutes.YieldDepositComplete, route.params);
        }
    }, [isSheetPresented, navigation, route.params, session?.step]);

    const handleGoBackToApproval = useCallback(() => {
        if (!flowKey || isDepositPending) {
            return;
        }

        reportDeposit({ action: 'continue', type: 'modify-allowance' });

        dispatch(
            yieldActions.enterModifyMode({
                flowType: 'deposit',
                flowKey,
                amount: amountValue || undefined,
            }),
        );

        navigation.dispatch(
            StackActions.popTo(YieldStackRoutes.YieldDepositApproval, route.params),
        );
    }, [amountValue, dispatch, flowKey, isDepositPending, navigation, reportDeposit, route.params]);

    const reportSimulationAction = useCallback(
        (action: 'continue' | 'cancel') => reportDeposit({ action, type: 'tx-simulation-modal' }),
        [reportDeposit],
    );
    const navigateToReview = useCallback(() => {
        navigation.navigate(YieldStackRoutes.YieldDepositReview, route.params);
    }, [navigation, route.params]);
    const simulationSheet = useYieldTxSimulationSheet({
        flowKey,
        flowType: 'deposit',
        onConfirmed: navigateToReview,
        onReportAction: reportSimulationAction,
    });

    const { handleSubmitDeposit } = useYieldDepositSubmit({
        amount: amountValue,
        onActionReady: simulationSheet.openSimulation,
        preparedAction: depositFee.preparedAction,
    });

    const handleContinue = useCallback(() => {
        if (isSubmitDisabled) {
            return;
        }

        const apyBreakdown = getApyBreakdown(yieldFlowData.vault?.rewardRate?.components);

        reportDeposit({
            action: 'continue',
            type: 'deposit',
            wrappedNative: yieldFlowData.isWrappedNativeVault,
            ...(apyBreakdown && { apyBreakdown }),
        });

        handleSubmitDeposit();
    }, [
        handleSubmitDeposit,
        isSubmitDisabled,
        reportDeposit,
        yieldFlowData.isWrappedNativeVault,
        yieldFlowData.vault,
    ]);

    const handleMaxPressWithAnalytics = useCallback(() => {
        reportInteraction({ element: 'deposit-max', value: 'deposit' });
        handleMaxPress();
    }, [handleMaxPress, reportInteraction]);

    const reportCurrencyToggle = useYieldCurrencyToggleAnalytics({
        networkSymbol: account?.symbol,
        vaultId: yieldFlowData.vault?.id,
    });

    const handleCloseDeposit = useCallback(() => {
        navigateToInitialScreen();

        if (!flowKey || session?.action.pendingTransaction) {
            return;
        }

        dispatch(yieldActions.disposeSession({ flowType: 'deposit', flowKey }));
    }, [dispatch, flowKey, navigateToInitialScreen, session?.action.pendingTransaction]);

    // The completed session keeps the screen under the sheet until the sheet is dismissed.
    const isScreenReady = isDepositSessionReady || isSheetPresented;

    if (yieldFlowData.resolutionStatus !== 'resolved' || !isScreenReady) {
        return { status: 'loading' as const };
    }

    return {
        status: 'ready' as const,
        yieldFlowData,
        tokenContract: route.params.tokenContract,
        accountLabel:
            yieldFlowData.account.accountLabel ?? getNetwork(yieldFlowData.account.symbol).name,
        isInteractionBlocked: isDepositPending || isSheetPresented,
        disabledAlert: messageSystem.isDisabled
            ? { content: messageSystem.content, variant: messageSystem.variant }
            : null,
        header: {
            onClose: handleCloseDeposit,
        },
        stepCard: {
            hasWrapStep: yieldFlowData.isWrappedNativeVault,
            isApprovalStepSkipped: !!session?.approval.isSkipped,
            isWrapStepSkipped: !session?.result.wrappedAmount,
            onEditWrapStep: returnToWrapStep,
            onEditApprovalStep: handleGoBackToApproval,
        },
        approvedAmountCard: {
            amount: allowanceAmount ?? null,
            isUnlimited: isApprovedAmountUnlimited,
        },
        amountInput: {
            form,
            balance: availableBalance,
            onMaxPress: handleMaxPressWithAnalytics,
            onCurrencyChange: reportCurrencyToggle,
        },
        isApprovalInsufficient,
        feeReserveTopUpAmount:
            nativeFeeStatus === 'below-recommended' ? gasReserve.recommended : null,
        feeSection: {
            isVisible: isValid && !!amountValue && !isApprovalInsufficient,
            fees: depositFee,
        },
        footer: {
            amountValue,
            estimatedRewardsTokenContract: yieldFlowData.isWrappedNativeVault
                ? undefined
                : route.params.tokenContract,
            isDisabled: isSubmitDisabled,
            isLoading: isActionSubmitting || depositFee.isPreparingDepositFee,
            onContinue: handleContinue,
        },
        pendingModal:
            displayedPendingTransaction && pendingModalProps
                ? {
                      pendingTransaction: displayedPendingTransaction,
                      modalProps: pendingModalProps,
                      bottomSheetRef: pendingBottomSheetRef,
                  }
                : null,
        simulationSheet: simulationSheet.preparedAction
            ? {
                  bottomSheetRef: simulationSheet.bottomSheetRef,
                  unsignedTransaction: simulationSheet.preparedAction.unsignedTransaction,
                  onConfirm: simulationSheet.handleConfirm,
                  onCancel: simulationSheet.handleCancel,
              }
            : null,
    };
};
