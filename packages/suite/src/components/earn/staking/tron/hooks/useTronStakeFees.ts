import { type StakingAmount } from '@suite-common/earn-staking-common';
import { selectRawNetworkFeeInfo } from '@suite-common/wallet-core';
import { type Account, type FeeInfo } from '@suite-common/wallet-types';
import { getConvertedOrDefaultFeeInfo } from '@suite-common/wallet-utils';
import { type PrecomposedLevels } from '@trezor/network-module-suite-common-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { type TronStakeOperation } from './useTronStakeOperation';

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

    const hasError =
        operation.error?.kind === 'plan-failed' || operation.error?.kind === 'compose-failed';

    const retry = operation.retryPreparation;

    const { step } = operation;

    const stakingLevel =
        step !== null && 'composed' in step ? step.composed.feeLevels.normal : undefined;
    const maxAmount = stakingLevel?.max ?? null;

    return { feeInfo, composedLevels, hasError, retry, maxAmount };
};
