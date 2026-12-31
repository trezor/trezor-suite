import { useCallback, useEffect, useMemo, useState } from 'react';
import { Keyboard } from 'react-native';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { toTokenAddress, toTokenSymbol } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type ComposeYieldWithdrawErrorReason,
    type YieldWithdrawOperation,
    getConvertedOutputTokenBalanceToInputTokenAmount,
    getWithdrawRequestAmount,
    getYieldWithdrawInputToken,
    getYieldWithdrawalLimit,
    splitYieldPendingTransaction,
    yieldActions,
} from '@suite-common/wallet-core';
import { asAmountSubunit, getApyBreakdown, subunitsToUnits } from '@suite-common/wallet-utils';
import { useBottomSheetModal } from '@suite-native/atoms';
import { useCryptoFiatConverters } from '@suite-native/formatters';
import { decimalTransformer } from '@suite-native/helpers';
import {
    type StackNavigationProps,
    type YieldStackParamList,
    YieldStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { useValueChangeEffect } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { useYieldFlowScreenBase } from './useYieldFlowScreenBase';
import { isAmountInputValueValid } from '../../../utils/yield/yieldFiatAmountUtils';
import { getYieldWithdrawAmountValidationError } from '../../../utils/yield/yieldWithdrawUtils';
import { useYieldFlowAnalytics, useYieldFormExitAnalytics } from '../useYieldFlowAnalytics';
import { useYieldPendingSheet } from '../useYieldPendingSheet';
import { useYieldPendingTransactionDetails } from '../useYieldPendingTransactionDetails';
import { useYieldPendingTransactionTracking } from '../useYieldPendingTransactionTracking';
import { useYieldWithdrawFees } from '../useYieldWithdrawFees';

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldWithdraw>;
type NavigationProps = StackNavigationProps<YieldStackParamList, YieldStackRoutes.YieldWithdraw>;

const getYieldWithdrawOperationByInputView = (
    activeView: 'primary' | 'secondary',
): YieldWithdrawOperation => (activeView === 'secondary' ? 'redeem' : 'withdraw');

export const useYieldWithdrawController = () => {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation<NavigationProps>();
    const { dispatch } = useServices(injectDispatch);

    const [assetAmount, setAssetAmount] = useState('');
    const [sharesAmount, setSharesAmount] = useState('');
    const [isMaxWithdrawInfoVisible, setIsMaxWithdrawInfoVisible] = useState(false);
    const [isMaxSelected, setIsMaxSelected] = useState(false);
    const {
        bottomSheetRef: pendingBottomSheetRef,
        closeModal: closePendingBottomSheet,
        openModal: openPendingBottomSheet,
    } = useBottomSheetModal();

    const { isFocused, messageSystem, session, yieldFlowData } = useYieldFlowScreenBase({
        flowType: 'withdraw',
        routeParams: route.params,
        shouldDisposeSessionOnGoBack: true,
    });
    const operation = session?.withdrawOperation ?? 'withdraw';
    const isSharesInput = operation === 'redeem';
    const amount = isSharesInput ? sharesAmount : assetAmount;

    const {
        account,
        depositedAmount,
        depositedSharesAmount,
        flowData,
        flowKey,
        isWrappedNativeVault,
        resolutionStatus,
        vault,
    } = yieldFlowData;

    const setOperation = useCallback(
        (nextOperation: YieldWithdrawOperation) => {
            if (!flowKey) {
                return;
            }

            dispatch(
                yieldActions.setWithdrawOperation({
                    flowType: 'withdraw',
                    flowKey,
                    operation: nextOperation,
                }),
            );
        },
        [dispatch, flowKey],
    );

    const { reportInteraction, reportWithdraw } = useYieldFlowAnalytics({
        networkSymbol: account?.symbol,
        vaultId: vault?.id,
    });

    useYieldFormExitAnalytics({
        flowType: 'withdraw',
        networkSymbol: account?.symbol,
        vaultId: vault?.id,
        isEnabled: resolutionStatus === 'resolved',
        isCompleted: session?.step === 'complete' || session?.step === 'unwrap',
    });

    const activeInputToken = flowData
        ? getYieldWithdrawInputToken({ flowData, operation })
        : undefined;
    const withdrawalLimit = useMemo(
        () =>
            vault && depositedSharesAmount !== null
                ? getYieldWithdrawalLimit(vault, depositedSharesAmount)
                : null,
        [depositedSharesAmount, vault],
    );
    const isWithdrawalPaused = withdrawalLimit?.type === 'unavailable';
    const partialLimit = withdrawalLimit?.type === 'partial' ? withdrawalLimit : null;

    // A liquidity refresh must not silently change the amount the user chose.
    useValueChangeEffect(partialLimit?.amount ?? withdrawalLimit?.type, () => {
        setIsMaxSelected(false);
        setIsMaxWithdrawInfoVisible(false);
    });

    const amountValidationError = getYieldWithdrawAmountValidationError({
        amount,
        availableAmount: isSharesInput ? partialLimit?.shares : partialLimit?.amount,
        decimals: activeInputToken?.decimals,
    });

    const isAmountValidationErrorDisplayed = !!amountValidationError;

    const maxAmount = isSharesInput ? depositedSharesAmount : depositedAmount;
    const isAmountTooHigh = useMemo(
        () => !!amount && !!maxAmount && new BigNumber(amount).gt(maxAmount),
        [amount, maxAmount],
    );
    const onComposeError = useCallback(
        (errorMessage: ComposeYieldWithdrawErrorReason) =>
            reportWithdraw({
                action: 'continue',
                type: 'error',
                operation,
                errorMessage,
            }),
        [reportWithdraw, operation],
    );
    const withdrawFees = useYieldWithdrawFees({
        amount,
        operation,
        flowData,
        flowKey,
        onComposeError,
        isEnabled:
            resolutionStatus === 'resolved' &&
            !!amount &&
            !isWithdrawalPaused &&
            !isAmountTooHigh &&
            !isAmountValidationErrorDisplayed,
    });
    const {
        feeInBaseUnits: withdrawFee,
        formDraft: withdrawFeeFormDraft,
        isWithdrawFeeReady,
        hasFeeEstimationError,
        isComposingWithdrawFee,
        preparedAction,
    } = withdrawFees;
    const feeFiatConverters = useCryptoFiatConverters({
        symbol: account?.symbol ?? null,
    });
    const amountFiatTokenContract = activeInputToken?.contractAddress
        ? toTokenAddress(activeInputToken.contractAddress)
        : undefined;

    const amountFiatConverters = useCryptoFiatConverters({
        symbol: account?.symbol ?? null,
        tokenContract: amountFiatTokenContract,
    });

    const shouldShowNetworkFeeWarning = useMemo(() => {
        if (
            !amount ||
            isAmountValidationErrorDisplayed ||
            !withdrawFee ||
            resolutionStatus !== 'resolved'
        ) {
            return false;
        }

        const amountFiat = amountFiatConverters?.convertCryptoToFiat(new BigNumber(amount));
        const feeUnits = subunitsToUnits({
            value: asAmountSubunit(new BigNumber(withdrawFee)),
            symbol: account.symbol,
        });
        const feeFiat = feeFiatConverters?.convertCryptoToFiat(new BigNumber(feeUnits));

        return !!amountFiat && !!feeFiat && feeFiat.gt(amountFiat);
    }, [
        account,
        amount,
        isAmountValidationErrorDisplayed,
        amountFiatConverters,
        feeFiatConverters,
        resolutionStatus,
        withdrawFee,
    ]);

    const pendingTransaction = session?.action.pendingTransaction ?? null;
    const { actionPendingTransaction } = splitYieldPendingTransaction(
        pendingTransaction,
        'withdraw',
    );
    const isWithdrawPending = !!actionPendingTransaction;
    const { displayedPendingTransaction, isSheetPresented, handleSheetDismissed } =
        useYieldPendingSheet(actionPendingTransaction);
    const { explorerUrl, openInBlockchain } = useYieldPendingTransactionDetails({
        accountKey: account?.key ?? null,
        txid: displayedPendingTransaction?.txid ?? null,
        transactionType: displayedPendingTransaction?.type,
        vaultId: vault?.id,
    });
    const isSubmitDisabled =
        isWithdrawalPaused ||
        !amount ||
        isWithdrawPending ||
        isAmountTooHigh ||
        isAmountValidationErrorDisplayed ||
        !isWithdrawFeeReady ||
        messageSystem.isDisabled;

    useYieldPendingTransactionTracking({
        account,
        flowKey,
        flowType: 'withdraw',
        pendingTransaction: actionPendingTransaction,
        vault,
    });

    useEffect(() => {
        if (!isFocused || !isWithdrawPending) {
            closePendingBottomSheet();

            return;
        }

        openPendingBottomSheet();
    }, [closePendingBottomSheet, isFocused, isWithdrawPending, openPendingBottomSheet]);

    useEffect(() => {
        // Wait for sheet dismissal to avoid a Fabric crash (see useYieldPendingSheet).
        if (isSheetPresented) {
            return;
        }

        if (session?.step === 'unwrap') {
            navigation.replace(YieldStackRoutes.YieldWithdrawUnwrap, route.params);

            return;
        }

        if (session?.step === 'complete') {
            navigation.replace(YieldStackRoutes.YieldWithdrawComplete, route.params);
        }
    }, [isSheetPresented, navigation, route.params, session?.step]);

    const getSharesAmountFromAssetAmount = useCallback(
        (value: string) => {
            if (resolutionStatus !== 'resolved') {
                return '';
            }

            return (
                getWithdrawRequestAmount({
                    networkSymbol: account.symbol,
                    amount: value,
                    token: vault.token,
                    receiptToken: flowData.receiptToken,
                    pricePerShare: vault.state?.pricePerShareState?.price,
                }) ?? ''
            );
        },
        [account, flowData, resolutionStatus, vault],
    );

    const getAssetAmountFromSharesAmount = useCallback(
        (value: string) => {
            if (resolutionStatus !== 'resolved') {
                return '';
            }

            return getConvertedOutputTokenBalanceToInputTokenAmount({
                networkSymbol: account.symbol,
                token: vault.token,
                outputToken: vault.outputToken,
                outputTokenBalance: value,
                pricePerShareState: vault.state?.pricePerShareState,
            });
        },
        [account, resolutionStatus, vault],
    );

    const handleMaxChange = useCallback(
        (value: boolean) => {
            if (!value) {
                setIsMaxSelected(false);
                setAssetAmount('');
                setSharesAmount('');
                setIsMaxWithdrawInfoVisible(false);

                return;
            }

            if (isWithdrawalPaused || !depositedAmount || !depositedSharesAmount) {
                return;
            }

            setIsMaxSelected(true);

            reportInteraction({
                element: 'withdraw-max',
                value: isSharesInput ? 'shares' : 'asset',
            });

            // Max switches inputs, so release the keyboard from the current one.
            Keyboard.dismiss();

            if (partialLimit) {
                setAssetAmount(partialLimit.amount);
                setSharesAmount(partialLimit.shares);
                setIsMaxWithdrawInfoVisible(false);
                setOperation('withdraw');

                return;
            }

            setAssetAmount(depositedAmount);
            setSharesAmount(depositedSharesAmount);

            if (isSharesInput) {
                return;
            }

            // Redeem all shares to avoid leaving yield dust.
            setOperation('redeem');
            setIsMaxWithdrawInfoVisible(true);
        },
        [
            depositedAmount,
            depositedSharesAmount,
            isSharesInput,
            isWithdrawalPaused,
            partialLimit,
            reportInteraction,
            setOperation,
        ],
    );

    const handleAmountChange = useCallback(
        (value: string) => {
            if (!flowData) {
                return;
            }

            setIsMaxWithdrawInfoVisible(false);

            const transformedValue = decimalTransformer(value);

            if (!transformedValue) {
                setAssetAmount('');
                setSharesAmount('');

                return;
            }

            const inputDecimals = isSharesInput
                ? vault?.outputToken?.decimals
                : flowData.token.decimals;

            if (
                inputDecimals != null &&
                !isAmountInputValueValid({ value: transformedValue, decimals: inputDecimals })
            ) {
                return;
            }

            if (isSharesInput) {
                setSharesAmount(transformedValue);
                setAssetAmount(getAssetAmountFromSharesAmount(transformedValue));

                return;
            }

            setAssetAmount(transformedValue);
            setSharesAmount(getSharesAmountFromAssetAmount(transformedValue));
        },
        [
            flowData,
            getAssetAmountFromSharesAmount,
            getSharesAmountFromAssetAmount,
            isSharesInput,
            vault?.outputToken?.decimals,
        ],
    );

    const handleClose = useCallback(() => {
        if (isWithdrawPending) {
            openPendingBottomSheet();

            return;
        }

        navigation.goBack();
    }, [isWithdrawPending, navigation, openPendingBottomSheet]);

    const handleInputSwitch = useCallback(
        (activeView: 'primary' | 'secondary') => {
            reportInteraction({
                element: 'withdraw-unit-toggle',
                value: activeView === 'secondary' ? 'shares' : 'asset',
            });

            setIsMaxWithdrawInfoVisible(false);
            setOperation(getYieldWithdrawOperationByInputView(activeView));
        },
        [reportInteraction, setOperation],
    );

    const handleContinue = useCallback(() => {
        if (!flowKey || isSubmitDisabled || !preparedAction) {
            return;
        }

        Keyboard.dismiss();

        const apyBreakdown = getApyBreakdown(vault?.rewardRate?.components);

        reportWithdraw({
            action: 'continue',
            type: 'withdraw',
            operation,
            wrappedNative: isWrappedNativeVault,
            ...(apyBreakdown && { apyBreakdown }),
        });

        dispatch(yieldActions.discardTransaction());
        dispatch(
            yieldActions.storeActionReviewData({
                amount: preparedAction.amount,
                flowKey,
                flowType: 'withdraw',
                operation,
                receiptAmount: preparedAction.amount,
                unsignedTransaction: preparedAction.unsignedTransaction,
            }),
        );
        navigation.navigate(YieldStackRoutes.YieldWithdrawReview, route.params);
    }, [
        dispatch,
        operation,
        flowKey,
        isSubmitDisabled,
        isWrappedNativeVault,
        navigation,
        preparedAction,
        reportWithdraw,
        route.params,
        vault,
    ]);

    if (yieldFlowData.resolutionStatus !== 'resolved' || !activeInputToken) {
        return { status: 'loading' as const };
    }

    const resolvedAccount = yieldFlowData.account;
    const resolvedVault = yieldFlowData.vault;
    const underlyingTokenSymbol = toTokenSymbol(yieldFlowData.flowData.token.symbol);
    const vaultTokenSymbol = toTokenSymbol(yieldFlowData.flowData.receiptToken.symbol);

    const activeUnitTokenContract = activeInputToken.contractAddress
        ? toTokenAddress(activeInputToken.contractAddress)
        : undefined;
    const vaultTokenContract = resolvedVault.outputToken?.address
        ? toTokenAddress(resolvedVault.outputToken.address)
        : undefined;
    const headerTokenContract = resolvedVault.token.address
        ? toTokenAddress(resolvedVault.token.address)
        : route.params.tokenContract;

    return {
        status: 'ready' as const,
        withdrawalLimit,
        yieldFlowData,
        tokenContract: route.params.tokenContract,
        accountLabel: resolvedAccount.accountLabel ?? getNetwork(resolvedAccount.symbol).name,
        isInteractionBlocked: isWithdrawPending,
        disabledAlert: messageSystem.isDisabled
            ? { content: messageSystem.content, variant: messageSystem.variant }
            : null,
        header: {
            tokenContract: headerTokenContract,
            onClose: handleClose,
        },
        stepCard: {
            hasUnwrapStep: isWrappedNativeVault,
        },
        amountForm: {
            assetAmount,
            sharesAmount,
            isSharesInput,
            isMaxSelected,
            onAmountChange: handleAmountChange,
            onInputSwitch: handleInputSwitch,
            onMaxChange: handleMaxChange,
            validationError: amountValidationError,
            underlyingTokenSymbol,
            vaultTokenSymbol,
        },
        depositedRow: maxAmount
            ? {
                  amount: maxAmount,
                  tokenContract: activeUnitTokenContract,
                  approximateAmount: assetAmount || (depositedAmount ?? ''),
              }
            : null,
        feeEstimationError:
            hasFeeEstimationError && !isWithdrawalPaused && !isAmountValidationErrorDisplayed
                ? { onRetry: withdrawFees.retryFeeEstimation }
                : null,
        feeSelector:
            withdrawFeeFormDraft &&
            !hasFeeEstimationError &&
            !isWithdrawalPaused &&
            !isAmountValidationErrorDisplayed
                ? {
                      formDraft: withdrawFeeFormDraft,
                      formDraftKey: withdrawFees.formDraftKey,
                      getCustomFeeLevel: withdrawFees.getCustomFeeLevel,
                      selectedFee: withdrawFees.selectedFee,
                      updateFeeLevelThunk: withdrawFees.updateFeeLevelThunk,
                  }
                : null,
        warning: {
            isAmountTooHigh:
                !isWithdrawalPaused && !isAmountValidationErrorDisplayed && isAmountTooHigh,
            isMaxWithdrawInfoVisible:
                isMaxWithdrawInfoVisible && withdrawalLimit?.type === 'unlimited',
            shouldShowNetworkFeeWarning:
                !isWithdrawalPaused &&
                !isAmountValidationErrorDisplayed &&
                shouldShowNetworkFeeWarning,
        },
        footer: {
            isDisabled: isSubmitDisabled,
            isLoading: isComposingWithdrawFee,
            onContinue: handleContinue,
        },
        pendingModal: displayedPendingTransaction
            ? {
                  pendingTransaction: displayedPendingTransaction,
                  bottomSheetRef: pendingBottomSheetRef,
                  onDismiss: handleSheetDismissed,
                  isExploreDisabled: !explorerUrl,
                  onExplorePress: openInBlockchain,
                  amountTokenContract: activeUnitTokenContract,
                  vaultTokenContract,
              }
            : null,
    };
};
