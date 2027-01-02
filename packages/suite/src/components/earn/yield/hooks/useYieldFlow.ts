import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type UseFormReturn } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { injectDesktopAnalytics } from '@suite/analytics';
import { type TranslationKey } from '@suite/intl';
import { openModal } from '@suite/modal';
import { events } from '@suite-common/analytics';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import {
    type YieldAllowanceStatus,
    type YieldApproveModalState,
    type YieldFlowDisplayToken,
    type YieldFlowFormValues,
    type YieldFlowStepId,
    type YieldFlowToken,
    type YieldGasReserve,
    type YieldNativeFeeStatus,
    type YieldPendingTransactionState,
    type YieldPositionFlowType,
    type YieldRootState,
    type YieldWithdrawalLimit,
    handleYieldApproveCancelThunk,
    handleYieldApproveSuccessTxidThunk,
    hasYieldSessionTransactionActivity,
    initYieldAllowanceThunk,
    isYieldDepositAvailable,
    selectYieldSession,
    submitYieldApproveThunk,
    submitYieldRevokeThunk,
    useYieldGasReserve,
    yieldActions,
} from '@suite-common/wallet-core';
import { type Account, type AllowanceAction } from '@suite-common/wallet-types';
import { getAllowanceAction } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { isWrappedNativeToken } from '@trezor/network-ethereum-suite-common';
import { useCurrentRef, useFreshRef } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { submitYieldDepositThunk } from '#src/actions/wallet/stablecoin-yield/submitYieldDepositThunk';
import { submitYieldWithdrawThunk } from '#src/actions/wallet/stablecoin-yield/submitYieldWithdrawThunk';
import { submitUnwrapNativeTokenThunk } from '#src/actions/wallet/unwrapNativeTokenThunks';
import { submitWrapNativeTokenThunk } from '#src/actions/wallet/wrapNativeTokenThunks';
import { type EarnAmountCardFiatToggleProps } from '#src/components/earn/common/EarnAmountCard';
import { useDeviceReadyGuardWithToast } from '#src/hooks/wallet/useDeviceReadyGuardWithToast';

import {
    getYieldModifyAmountInput,
    isAmountGreaterThan,
    shouldInitializeYieldAllowance,
} from '../yieldFlowUtils';
import { useYieldFlowData } from './useYieldFlowData';
import { type AmountIssue, useYieldForm } from './useYieldForm';
import { useYieldPendingTransactionTracking } from './useYieldPendingTransactionTracking';

type UseYieldFlowProps = {
    account: Account;
    vault: YieldDtoV2;
    flowType: YieldPositionFlowType;
};

type YieldFlowStepState = {
    currentStep: YieldFlowStepId;
    isWrappedNativeVault: boolean;
};

export type UseYieldFlowResult = {
    account: Account;
    vault: YieldDtoV2;
    token: YieldFlowToken | null;
    receiptToken: YieldFlowDisplayToken | null;
    apy: number | null;
    depositedAmount: string;
    depositedSharesAmount: string;
    flowKey: string;
    maxAmount: string;
    withdrawalLimit: YieldWithdrawalLimit;
    flowType: YieldPositionFlowType;
    liveAmount: string;
    completedAmount: string;
    completedReceivedAmount: string;
    unwrappedAmount: string | null;
    wrappedAmount: string | null;
    errorMessage: TranslationKey | undefined;
    approveModalState: YieldApproveModalState | null;
    pendingTransaction: YieldPendingTransactionState | null;
    allowanceAmount: string;
    allowanceStatus: YieldAllowanceStatus;
    approvalAction: AllowanceAction;
    canRevokeAllowance: boolean;
    hasWrappedTokenBalance: boolean;
    amountIssues: AmountIssue[];
    gasReserve: YieldGasReserve;
    nativeFeeStatus: YieldNativeFeeStatus;
    isApprovalInsufficient: boolean;
    isSubmittingApprove: boolean;
    isSubmittingAction: boolean;
    isDepositPaused: boolean;
    ensureApprovalReady: () => Promise<boolean>;
    hasTransactionActivity: boolean;
    setAmountInput: (amount: string) => void;
    submitWrap: () => void;
    skipWrap: () => void;
    returnToWrapStep: () => void;
    submitUnwrap: () => void;
    skipUnwrap: () => void;
    submitApprovalAction: () => void;
    skipApprove: () => void;
    submitAction: () => void;
    revokeAllowance: () => void;
    enterModifyApproval: () => void;
    handleApproveModalCancel: () => Promise<void>;
    handleApproveSuccessTxid: (txid: string) => void;
    openPendingTransaction: (txid: string) => void;
    retryInitAllowance: () => void;
    fiatToggle: EarnAmountCardFiatToggleProps | undefined;
    setMaxAmount: (cryptoMax: string) => void;
    methods: UseFormReturn<YieldFlowFormValues>;
    flow: YieldFlowStepState;
};

/** Context value type shared by both deposit and withdraw — non-null token/receiptToken/vault. */
export type YieldFlowContextValues = Omit<
    UseYieldFlowResult,
    'token' | 'receiptToken' | 'vault'
> & {
    token: YieldFlowToken;
    receiptToken: YieldFlowDisplayToken;
    vault: YieldDtoV2;
};

export const useYieldFlow = ({
    account,
    vault,
    flowType,
}: UseYieldFlowProps): UseYieldFlowResult => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const initAllowancePromiseRef = useRef<{ abort: () => void } | null>(null);

    const yieldFlowData = useYieldFlowData({ account, vault });
    const { token, receiptToken, apy } = yieldFlowData;
    const depositedAmount = yieldFlowData.depositedAmount ?? '0';
    const depositedSharesAmount = yieldFlowData.depositedSharesAmount ?? '0';
    const flowKey = yieldFlowData.flowKey ?? '';

    const session = useSelector((state: YieldRootState) =>
        selectYieldSession(state, flowType, flowKey),
    );
    // Fresh rather than commit-lagging: callbacks read the current step and pending transaction
    // when invoked, including before the next effect commit.
    const sessionRef = useFreshRef(session);
    const { withdrawOperation } = session;

    // Frozen into the deposit session only; the other flows do not keep a reserve aside.
    const gasReserve = useYieldGasReserve({
        networkSymbol: account.symbol,
        isWrappedNativeVault: yieldFlowData.isWrappedNativeVault,
        tokenContractAddress: token?.contractAddress,
        flowType: flowType === 'deposit' ? flowType : undefined,
        flowKey: flowKey || null,
    });

    const {
        methods,
        liveAmount,
        maxAmount,
        withdrawalLimit,
        setAmountInput,
        amountIssues,
        nativeFeeStatus,
        fiatToggle,
        setMaxAmount,
        resetAmounts,
    } = useYieldForm({
        flowType,
        flowData: yieldFlowData,
        account,
        vault,
        flowKey,
        session,
        gasReserve,
    });
    const methodsRef = useCurrentRef(methods);
    const resetAmountsRef = useCurrentRef(resetAmounts);

    const flowDataRef = useCurrentRef({
        account,
        vault,
        token,
        receiptToken,
    });

    const ensureDeviceReady = useDeviceReadyGuardWithToast(account.deviceState);
    const isDepositPaused = flowType === 'deposit' && !isYieldDepositAvailable(vault);
    const isDepositPausedRef = useFreshRef(isDepositPaused);
    // A provider update can arrive while the user reconnects their device.
    const ensureActionReady = useCallback(
        async () => (await ensureDeviceReady()) && !isDepositPausedRef.current,
        [ensureDeviceReady, isDepositPausedRef],
    );

    const isWrappedNativeVault = isWrappedNativeToken(account.symbol, vault.token.address);
    const hasWrappedTokenBalance = isAmountGreaterThan({
        amount: token?.balance ?? '0',
        threshold: '0',
    });
    const hasWrappedTokenBalanceRef = useCurrentRef(hasWrappedTokenBalance);

    useEffect(() => {
        if (!flowKey) return;

        dispatch(
            yieldActions.enterSession({
                flowType,
                flowKey,
                isWrappedNativeVault,
                hasWrappedTokenBalance: hasWrappedTokenBalanceRef.current,
            }),
        );

        return () => {
            dispatch(yieldActions.disposeSession({ flowType, flowKey }));
        };
    }, [flowKey, flowType, dispatch, isWrappedNativeVault, hasWrappedTokenBalanceRef]);

    const { allowanceStatus } = session.approval;

    useEffect(
        () => () => {
            initAllowancePromiseRef.current?.abort();
            initAllowancePromiseRef.current = null;
        },
        [flowKey],
    );

    const runInitAllowance = useCallback(() => {
        if (flowType !== 'deposit' || isDepositPaused) {
            return;
        }

        const {
            account: currentAccount,
            vault: currentVault,
            token: currentToken,
            receiptToken: currentReceiptToken,
        } = flowDataRef.current;

        if (!currentToken || !currentReceiptToken || !currentVault) {
            return;
        }

        const promise = dispatch(
            initYieldAllowanceThunk({
                flowKey,
                flowType,
                flowData: {
                    account: currentAccount,
                    vault: currentVault,
                    token: currentToken,
                    receiptToken: currentReceiptToken,
                },
                // Only the approve step may auto-advance on a sufficient allowance; from the
                // action step this would undo a "modify approval" click made mid-read.
                shouldSkipApprovalStep: sessionRef.current.step === 'approve',
            }),
        );

        initAllowancePromiseRef.current = promise;
        void promise
            .unwrap()
            .catch(() => {
                analytics.report({
                    type: events.yieldInteractionEvent.name,
                    payload: {
                        element: 'allowance-error-banner',
                        networkSymbol: currentToken.networkSymbol,
                        vaultId: currentVault.id,
                    },
                });
            })
            .finally(() => {
                if (initAllowancePromiseRef.current === promise) {
                    initAllowancePromiseRef.current = null;
                }
            });
    }, [flowDataRef, analytics, dispatch, flowKey, flowType, isDepositPaused, sessionRef]);

    useEffect(() => {
        if (
            !shouldInitializeYieldAllowance({
                isWrappedNativeVault,
                hasWrappedNativeSession: session.isWrappedNativeVault,
                step: session.step,
                allowanceStatus,
            })
        ) {
            return;
        }

        runInitAllowance();
    }, [
        allowanceStatus,
        isWrappedNativeVault,
        runInitAllowance,
        session.isWrappedNativeVault,
        session.step,
    ]);

    useYieldPendingTransactionTracking({
        account,
        flowType,
        flowKey,
        vault,
    });

    const flow = useMemo(
        () => ({ currentStep: session.step, isWrappedNativeVault }),
        [session.step, isWrappedNativeVault],
    );

    const openPendingTransaction = useCallback(
        (txid: string) => {
            const pendingTxType = sessionRef.current.action.pendingTransaction?.type;
            if (pendingTxType) {
                analytics.report({
                    type: events.yieldInteractionEvent.name,
                    payload: {
                        element: 'pending-tx-open',
                        value: pendingTxType,
                        networkSymbol: account.symbol,
                        vaultId: vault.id,
                    },
                });
            }

            dispatch(
                openModal({
                    type: 'transaction-detail',
                    txid,
                    descriptor: account.descriptor,
                    symbol: account.symbol,
                    deviceState: account.deviceState,
                    flow: 'detail',
                    showCancelButton: true,
                }),
            );
        },
        [account, analytics, dispatch, vault.id, sessionRef],
    );

    const enterModifyApproval = useCallback(() => {
        dispatch(
            yieldActions.enterModifyMode({
                flowType,
                flowKey,
                amount: getYieldModifyAmountInput({
                    liveAmount: methodsRef.current.getValues('amountInput'),
                    actionAmount: sessionRef.current.action.amount,
                    maxAmount,
                }),
            }),
        );
    }, [dispatch, flowType, flowKey, methodsRef, sessionRef, maxAmount]);

    const resolveWrappedNativeStep = useCallback(
        (step: 'wrap' | 'unwrap') => {
            dispatch(
                yieldActions.resolveWrappedNativeStep({
                    flowType,
                    flowKey,
                    step,
                }),
            );
        },
        [dispatch, flowKey, flowType],
    );

    const submitWrappedNative = useCallback(
        async (step: 'wrap' | 'unwrap') => {
            if (
                (step === 'wrap' && flowType !== 'deposit') ||
                (step === 'unwrap' && flowType !== 'withdraw')
            ) {
                return;
            }

            if (!token?.contractAddress) {
                dispatch(
                    yieldActions.setError({
                        flowType,
                        flowKey,
                        error: 'TR_EARN_YIELD_ERROR_GENERIC',
                    }),
                );

                return;
            }

            const amount = methodsRef.current.getValues('amountInput');

            if (!isAmountGreaterThan({ amount, threshold: '0' })) {
                resolveWrappedNativeStep(step);

                return;
            }

            if (!(await ensureActionReady())) {
                return;
            }

            const wrappedToken = {
                ...token,
                contractAddress: token.contractAddress,
            };

            dispatch(yieldActions.startSubmittingWrappedNative({ flowType, flowKey }));
            try {
                let broadcastTx: { txid: string; fee: string; nonce: number } | undefined;

                if (step === 'wrap') {
                    broadcastTx = await dispatch(
                        submitWrapNativeTokenThunk({
                            account,
                            token: wrappedToken,
                            wrapAmount: amount,
                            yieldFlow: { flowType: 'deposit', flowKey, vaultId: vault.id },
                        }),
                    ).unwrap();
                } else if (flowType === 'withdraw') {
                    broadcastTx = await dispatch(
                        submitUnwrapNativeTokenThunk({
                            account,
                            token: wrappedToken,
                            unwrapAmount: amount,
                            yieldFlow: { operation: withdrawOperation, vaultId: vault.id },
                        }),
                    ).unwrap();
                }

                if (broadcastTx) {
                    dispatch(
                        yieldActions.setPendingTx({
                            flowType,
                            flowKey,
                            tx: {
                                type: step,
                                ...broadcastTx,
                                amount,
                                submittedAt: Date.now(),
                            },
                        }),
                    );
                }
            } catch {
                // The thunk handles compose/sign/broadcast failures itself (toast); this guards an
                // unexpected throw around it so the step surfaces an error instead of silently
                // rejecting. The step stays put, so the user can retry.
                dispatch(
                    yieldActions.setError({
                        flowType,
                        flowKey,
                        error: 'TR_EARN_YIELD_ERROR_GENERIC',
                    }),
                );
            } finally {
                dispatch(yieldActions.finishSubmittingAction({ flowType, flowKey }));
            }
        },
        [
            account,
            dispatch,
            ensureActionReady,
            flowKey,
            flowType,
            withdrawOperation,
            methodsRef,
            resolveWrappedNativeStep,
            token,
            vault.id,
        ],
    );

    const submitWrap = useCallback(() => {
        void submitWrappedNative('wrap');
    }, [submitWrappedNative]);

    const skipWrap = useCallback(() => {
        resolveWrappedNativeStep('wrap');
    }, [resolveWrappedNativeStep]);

    const returnToWrapStep = useCallback(() => {
        dispatch(yieldActions.returnToWrapStep({ flowType, flowKey }));
    }, [dispatch, flowKey, flowType]);

    const submitUnwrap = useCallback(() => {
        void submitWrappedNative('unwrap');
    }, [submitWrappedNative]);

    const skipUnwrap = useCallback(() => {
        resolveWrappedNativeStep('unwrap');
    }, [resolveWrappedNativeStep]);

    const submitApprove = useCallback(async () => {
        if (flowType !== 'deposit') {
            return;
        }

        if (!token || !receiptToken) {
            dispatch(
                yieldActions.setError({
                    flowType,
                    flowKey,
                    error: 'TR_EARN_YIELD_ERROR_GENERIC',
                }),
            );

            return;
        }

        if (!(await ensureActionReady())) {
            return;
        }

        const amount = methodsRef.current.getValues('amountInput');

        await dispatch(
            submitYieldApproveThunk({
                flowKey,
                flowType,
                flowData: { account, vault, token, receiptToken },
                amount,
            }),
        );
    }, [
        account,
        flowKey,
        flowType,
        receiptToken,
        dispatch,
        token,
        vault,
        methodsRef,
        ensureActionReady,
    ]);

    const revokeAllowance = useCallback(async () => {
        if (!token || !receiptToken) {
            dispatch(
                yieldActions.setError({
                    flowType,
                    flowKey,
                    error: 'TR_EARN_YIELD_ERROR_GENERIC',
                }),
            );

            return;
        }

        const amount = session.approval.allowanceAmount || '0';

        if (!(await ensureDeviceReady())) {
            return;
        }

        await dispatch(
            submitYieldRevokeThunk({
                flowKey,
                flowType,
                flowData: { account, vault, token, receiptToken },
                amount,
            }),
        );
        resetAmountsRef.current('');
    }, [
        account,
        flowKey,
        flowType,
        receiptToken,
        dispatch,
        token,
        vault,
        resetAmountsRef,
        session.approval.allowanceAmount,
        ensureDeviceReady,
    ]);

    const approvalAction = getAllowanceAction({
        requestedAmount: liveAmount,
        currentAllowanceAmount: session.approval.allowanceAmount,
        shouldConsiderAllowance: session.approval.origin === 'modify',
        isRevokeRequired: session.approval.isRevokeRequired,
        tokenContractAddress: token?.contractAddress,
    });

    const submitApprovalAction = useCallback(async () => {
        if (approvalAction === 'revoke') {
            await revokeAllowance();

            return;
        }

        await submitApprove();
    }, [approvalAction, revokeAllowance, submitApprove]);

    const skipApprove = useCallback(() => {
        dispatch(
            yieldActions.skipApprovalStep({
                flowType,
                flowKey,
                amount: methodsRef.current.getValues('amountInput'),
            }),
        );
    }, [dispatch, flowKey, flowType, methodsRef]);

    const submitAction = useCallback(async () => {
        if (!token || !receiptToken) {
            dispatch(
                yieldActions.setError({
                    flowType,
                    flowKey,
                    error: 'TR_EARN_YIELD_ERROR_GENERIC',
                }),
            );

            return;
        }

        if (!(await ensureActionReady())) {
            return;
        }

        const { vault: currentVault, account: currentAccount } = flowDataRef.current;
        if (currentVault.id !== vault.id || currentAccount.key !== account.key) return;

        const amount = methodsRef.current.getValues('amountInput');
        const flowData = { account, vault: currentVault, token, receiptToken };

        if (flowType === 'withdraw') {
            await dispatch(
                submitYieldWithdrawThunk({
                    flowKey,
                    flowData,
                    amount,
                    operation: withdrawOperation,
                }),
            );

            return;
        }

        await dispatch(
            submitYieldDepositThunk({
                flowKey,
                flowData,
                amount,
            }),
        );
    }, [
        account,
        flowKey,
        flowType,
        receiptToken,
        dispatch,
        token,
        vault.id,
        flowDataRef,
        methodsRef,
        ensureActionReady,
        withdrawOperation,
    ]);

    const handleApproveModalCancel = useCallback(async () => {
        await dispatch(
            handleYieldApproveCancelThunk({
                flowKey,
                flowType,
            }),
        );
    }, [dispatch, flowKey, flowType]);

    const handleApproveSuccessTxid = useCallback(
        (txid: string) => {
            dispatch(handleYieldApproveSuccessTxidThunk({ flowType, flowKey, txid }));
        },
        [dispatch, flowKey, flowType],
    );

    const allowanceAmount = session.approval.allowanceAmount ?? '0';
    const canRevokeAllowance = isAmountGreaterThan({ amount: allowanceAmount, threshold: '0' });
    const isApprovalInsufficient =
        session.approval.origin !== 'modify' &&
        session.approval.allowanceStatus === 'loaded' &&
        isAmountGreaterThan({
            amount: liveAmount,
            threshold: session.approval.allowanceAmount ?? undefined,
        });

    return {
        account,
        vault,
        token,
        receiptToken,
        apy,
        depositedAmount,
        depositedSharesAmount,
        flowKey,
        maxAmount,
        withdrawalLimit,
        flowType,
        liveAmount,
        completedAmount: session.result.completedAmount,
        completedReceivedAmount: session.result.completedReceivedAmount,
        unwrappedAmount: session.result.unwrappedAmount,
        wrappedAmount: session.result.wrappedAmount,
        errorMessage: session.error ?? undefined,
        approveModalState: session.approval.modalState,
        pendingTransaction: session.action.pendingTransaction,
        allowanceAmount,
        allowanceStatus: session.approval.allowanceStatus,
        approvalAction,
        canRevokeAllowance,
        hasWrappedTokenBalance,
        amountIssues,
        gasReserve,
        nativeFeeStatus,
        isApprovalInsufficient,
        isSubmittingApprove:
            session.approval.isSubmitting ||
            session.approval.allowanceStatus === 'loading' ||
            session.approval.modalState !== null,
        isSubmittingAction: session.action.isSubmitting,
        isDepositPaused,
        ensureApprovalReady:
            session.approval.modalState?.txType === 'revoke'
                ? ensureDeviceReady
                : ensureActionReady,
        hasTransactionActivity: hasYieldSessionTransactionActivity(session),
        setAmountInput,
        submitWrap,
        skipWrap,
        returnToWrapStep,
        submitUnwrap,
        skipUnwrap,
        submitApprovalAction,
        skipApprove,
        submitAction,
        revokeAllowance,
        enterModifyApproval,
        handleApproveModalCancel,
        handleApproveSuccessTxid,
        openPendingTransaction,
        retryInitAllowance: runInitAllowance,
        fiatToggle,
        setMaxAmount,
        methods,
        flow,
    };
};
