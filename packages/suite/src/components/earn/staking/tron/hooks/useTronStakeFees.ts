import { STAKING_PRODUCT_ERROR_CODES, type StakingAmount } from '@suite-common/earn-staking-common';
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

type WithFeeEstimateParams = Pick<TronStakeOperation, 'composedLevels' | 'step'>;

const withFeeEstimate = ({
    composedLevels,
    step,
}: WithFeeEstimateParams): PrecomposedLevels | undefined => {
    if (composedLevels === null) return undefined;

    const level = composedLevels.normal;
    const stakingLevel =
        step !== null && 'composed' in step ? step.composed.feeLevels.normal : null;

    if (
        level?.type !== 'error' ||
        stakingLevel?.type !== 'error' ||
        stakingLevel.fee === undefined
    ) {
        return composedLevels;
    }

    return {
        ...composedLevels,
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

    const composedLevels = withFeeEstimate(operation);

    const { error } = operation;

    const hasError = error?.kind === 'plan-failed' || error?.kind === 'compose-failed';

    const hasFeeEstimateError =
        error?.kind === 'compose-failed' &&
        (error.code === null || isArrayMember(error.code, FEE_ESTIMATE_FAILURE_CODES));

    const retry = operation.retryPreparation;

    const { step } = operation;

    const stakingLevel =
        step !== null && 'composed' in step ? step.composed.feeLevels.normal : undefined;
    const maxAmount = stakingLevel?.max ?? null;

    return { feeInfo, composedLevels, hasError, hasFeeEstimateError, retry, maxAmount };
};
