import { useState } from 'react';

import { toPrecomposedLevels } from '@suite-common/earn-staking';
import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAmount,
} from '@suite-common/earn-staking-common';
import { selectRawNetworkFeeInfo } from '@suite-common/wallet-core';
import { type Account, type FeeInfo } from '@suite-common/wallet-types';
import { getConvertedOrDefaultFeeInfo } from '@suite-common/wallet-utils';
import { type PrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { isArrayMember } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { type TronStakeOperation } from './useTronStakeOperation';

const FEE_ESTIMATE_FAILURE_CODES: readonly string[] = [
    STAKING_PRODUCT_ERROR_CODES.composeFailed,
    STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed,
    STAKING_PRODUCT_ERROR_CODES.backendUnavailable,
];

// A level the balance cannot pay still shows the fee it was priced at, as its estimate.
const toDisplayedLevels = (composed: ComposedStakingStep | null): PrecomposedLevels | undefined => {
    if (composed === null) return undefined;

    const levels = toPrecomposedLevels(composed);
    const level = levels.normal;
    const stakingLevel = composed.feeLevels.normal;

    if (
        level?.type !== 'error' ||
        stakingLevel?.type !== 'error' ||
        stakingLevel.fee === undefined
    ) {
        return levels;
    }

    return {
        ...levels,
        normal: {
            ...level,
            estimatedTransaction: {
                type: 'final',
                fee: stakingLevel.fee,
                totalSpent: stakingLevel.fee,
                feePerByte: '',
                bytes: 0,
                inputs: [],
                outputs: [],
                outputsPermutation: [],
            },
        },
    };
};

type StepQuote = {
    sessionId: string;
    stepId: string;
    composed: ComposedStakingStep;
};

interface TronStakeFees {
    feeInfo: FeeInfo;
    composedLevels: PrecomposedLevels | undefined;
    hasError: boolean;
    hasFeeEstimateError: boolean;
    retry: () => void;
    maxAmount: StakingAmount | null;
}

interface UseTronStakeFeesProps {
    account: Account;
    operation: TronStakeOperation;
}

export const useTronStakeFees = ({ account, operation }: UseTronStakeFeesProps): TronStakeFees => {
    const rawFeeInfo = useSelector(state => selectRawNetworkFeeInfo(state, account.symbol));

    const feeInfo = getConvertedOrDefaultFeeInfo({
        networkType: account.networkType,
        feeInfo: rawFeeInfo,
    });

    const { session, step, error } = operation;

    const quote: StepQuote | null =
        session !== null && step !== null && 'composed' in step
            ? { sessionId: session.id, stepId: step.id, composed: step.composed }
            : null;

    // A step that awaits its confirmation holds no quote any more: the page keeps the one it
    // was sent at, so the fee stays shown until the chain confirms it.
    const [lastQuote, setLastQuote] = useState<StepQuote | null>(null);

    if (quote !== null && quote.composed !== lastQuote?.composed) {
        setLastQuote(quote);
    }

    const sentQuote =
        step?.status === 'awaiting' &&
        lastQuote?.sessionId === session?.id &&
        lastQuote?.stepId === step.id
            ? lastQuote
            : null;

    const composedLevels = toDisplayedLevels((quote ?? sentQuote)?.composed ?? null);

    const hasError = error?.kind === 'plan-failed' || error?.kind === 'compose-failed';

    const hasFeeEstimateError =
        error?.kind === 'compose-failed' &&
        (error.code === null || isArrayMember(error.code, FEE_ESTIMATE_FAILURE_CODES));

    const retry = operation.retryPreparation;

    const maxAmount = quote?.composed.feeLevels.normal?.max ?? null;

    return { feeInfo, composedLevels, hasError, hasFeeEstimateError, retry, maxAmount };
};
