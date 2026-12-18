import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type UseFormReturn, useForm, useWatch } from 'react-hook-form';

import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type ResolvedYieldFlowData,
    type YieldFlowFormValues,
    type YieldFlowStepId,
    type YieldGasReserve,
    type YieldNativeFeeStatus,
    type YieldPositionFlowType,
    type YieldSessionState,
    getWrappableNativeBalance,
    getYieldNativeFeeStatus,
    isYieldSessionResumable,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useCurrentRef, useFreshRef } from '@trezor/react-utils';

import { type EarnAmountCardFiatToggleProps } from '#src/components/earn/common/EarnAmountCard';

import {
    getYieldFiatRateToken,
    getYieldStepEntryAmount,
    getYieldUnwrapDefaultAmount,
    isAmountGreaterThan,
} from '../yieldFlowUtils';
import { useYieldFiatInput } from './useYieldFiatInput';

export type AmountIssue = 'amount-empty' | 'amount-too-high' | 'amount-invalid-decimals';

type UseYieldFormProps = {
    flowType: YieldPositionFlowType;
    flowData: ResolvedYieldFlowData;
    account: Account;
    vault: YieldDtoV2;
    flowKey: string;
    session: YieldSessionState;
    gasReserve: YieldGasReserve;
};

type UseYieldFormResult = {
    methods: UseFormReturn<YieldFlowFormValues>;
    liveAmount: string;
    maxAmount: string;
    setAmountInput: (amount: string) => void;
    amountIssues: AmountIssue[];
    nativeFeeStatus: YieldNativeFeeStatus;
    fiatToggle: EarnAmountCardFiatToggleProps | undefined;
    setMaxAmount: (cryptoMax: string) => void;
    resetAmounts: (cryptoAmount: string) => void;
};

export const useYieldForm = ({
    flowType,
    flowData,
    account,
    vault,
    flowKey,
    session,
    gasReserve,
}: UseYieldFormProps): UseYieldFormResult => {
    const methods = useForm<YieldFlowFormValues>({
        mode: 'onChange',
        defaultValues: {
            amountInput: '',
            fiatInput: '',
        },
    });
    const methodsRef = useCurrentRef(methods);
    const unwrapDefaultAmountRef = useRef<string | null>(null);

    const { token, receiptToken } = flowData;
    const depositedAmount = flowData.depositedAmount ?? '0';
    const depositedSharesAmount = flowData.depositedSharesAmount ?? '0';

    // Fresh rather than commit-lagging: entry reset must read the current resumable session amount.
    const sessionRef = useFreshRef(session);
    const { withdrawOperation } = session;
    const isSharesInput = flowType === 'withdraw' && withdrawOperation === 'redeem';

    const rateToken = getYieldFiatRateToken({
        step: session.step,
        flowType,
        accountSymbol: account.symbol,
        token,
    });
    const { fiatToggle, setMaxAmount, resetAmounts } = useYieldFiatInput({
        methods,
        symbol: rateToken?.symbol,
        tokenAddress: rateToken?.tokenAddress,
        decimals: token?.decimals ?? getNetwork(account.symbol).decimals,
        vaultId: vault.id,
    });
    const resetAmountsRef = useCurrentRef(resetAmounts);

    const getMaxAmount = (): string => {
        if (flowType === 'deposit') {
            if (session.step === 'wrap') {
                return getWrappableNativeBalance(account.formattedBalance, gasReserve.recommended);
            }

            return token?.balance ?? '';
        }

        if (session.step === 'unwrap') {
            return token?.balance ?? '';
        }

        if (isSharesInput) {
            return depositedSharesAmount;
        }

        return depositedAmount;
    };
    const maxAmount = getMaxAmount();

    // Changing the withdrawal operation changes the input unit.
    useEffect(() => {
        if (!flowKey) {
            return;
        }

        const resumedSession = isYieldSessionResumable(sessionRef.current)
            ? sessionRef.current
            : null;

        resetAmountsRef.current(
            resumedSession
                ? (resumedSession.action.pendingTransaction?.amount ??
                      resumedSession.action.amount ??
                      '')
                : '',
        );
    }, [flowKey, flowType, resetAmountsRef, sessionRef, withdrawOperation]);

    const prevStepRef = useRef<YieldFlowStepId | null>(null);

    // The unwrap step defaults to the amount just withdrawn, not the whole wrapped-native balance
    // — that would sweep in unrelated WETH (trezor/trezor-suite#30559).
    const pricePerShareState = vault.state?.pricePerShareState;
    const unwrapDefaultAmount = useMemo(() => {
        if (!token || !receiptToken || flowType !== 'withdraw') {
            return '';
        }

        return getYieldUnwrapDefaultAmount({
            operation: withdrawOperation,
            withdrawnAmount: session.result.completedAmount,
            token,
            receiptToken,
            pricePerShareState,
            persistedAssetAmount: session.result.completedReceiptAmount,
        });
    }, [
        flowType,
        pricePerShareState,
        receiptToken,
        session.result.completedAmount,
        session.result.completedReceiptAmount,
        token,
        withdrawOperation,
    ]);

    useEffect(() => {
        const prevStep = prevStepRef.current;
        const nextStep = session.step;
        prevStepRef.current = nextStep;

        if (prevStep === null || prevStep === nextStep) {
            return;
        }

        resetAmountsRef.current(
            getYieldStepEntryAmount({
                step: nextStep,
                committedAmount: session.action.amount,
                maxAmount,
                unwrapDefaultAmount,
            }),
        );
    }, [session.step, session.action.amount, maxAmount, unwrapDefaultAmount, resetAmountsRef]);

    useEffect(() => {
        if (session.step !== 'unwrap') {
            unwrapDefaultAmountRef.current = null;

            return;
        }

        const currentAmount = methodsRef.current.getValues('amountInput');

        if (
            unwrapDefaultAmountRef.current === null ||
            currentAmount === unwrapDefaultAmountRef.current
        ) {
            resetAmountsRef.current(unwrapDefaultAmount);
        }

        unwrapDefaultAmountRef.current = unwrapDefaultAmount;
    }, [methodsRef, resetAmountsRef, session.step, unwrapDefaultAmount]);

    const setAmountInput = useCallback(
        (amount: string) => {
            methodsRef.current.setValue('amountInput', amount);
        },
        [methodsRef],
    );

    const liveAmount = useWatch({ control: methods.control, name: 'amountInput' });
    // Max reserves gas, but manually entering the full native balance is allowed.
    const amountTooHighThreshold =
        flowType === 'deposit' && session.step === 'wrap' ? account.formattedBalance : maxAmount;
    // Errors on `amountInput` always block because it is submitted; hidden fiat errors block only
    // in fiat mode (trezor/trezor-suite#30900).
    const hasBlockingAmountError =
        !!methods.formState.errors.amountInput ||
        (fiatToggle?.currency === 'fiat' && !!methods.formState.errors.fiatInput);
    const amountIssues: AmountIssue[] = [];

    if (!liveAmount || !isAmountGreaterThan({ amount: liveAmount, threshold: '0' })) {
        amountIssues.push('amount-empty');
    }

    if (isAmountGreaterThan({ amount: liveAmount, threshold: amountTooHighThreshold })) {
        amountIssues.push('amount-too-high');
    }

    if (hasBlockingAmountError) {
        amountIssues.push('amount-invalid-decimals');
    }

    const nativeFeeStatus: YieldNativeFeeStatus =
        flowType === 'deposit'
            ? getYieldNativeFeeStatus({
                  nativeBalance: account.formattedBalance,
                  reserve: gasReserve,
                  isWrapStep: session.step === 'wrap',
                  isWrappedNativeVault: flowData.isWrappedNativeVault,
              })
            : 'sufficient';

    return {
        methods,
        liveAmount,
        maxAmount,
        setAmountInput,
        amountIssues,
        nativeFeeStatus,
        fiatToggle,
        setMaxAmount,
        resetAmounts,
    };
};
