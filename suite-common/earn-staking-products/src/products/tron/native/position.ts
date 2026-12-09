import {
    type GetPositionParams,
    type StakingPosition,
    type StakingPositionDetails,
    type StakingPositionTransaction,
    type StakingProductDescriptor,
} from '@suite-common/earn-staking-common';

import { type TronSuperRepresentative } from './types';
import {
    getParsedTronStakingInfo,
    getPositionBalances,
    getPositionOperations,
    getPositionTargets,
    getPositionUnlocks,
    getTronStakingOperation,
} from './utils';
import { getStakingPositionStatus } from '../../../utils/getStakingPositionStatus';
import { getStakingPositionTransactions } from '../../../utils/getStakingPositionTransactions';
import { isStakingOperationPending } from '../../../utils/isStakingOperationPending';
import { ZERO_STAKING_AMOUNT, isPositiveStakingAmount } from '../../../utils/stakingAmounts';

// The staking contract types of wallet-core tronStakingConstants.ts.
// Blockbook truncates the unlock and withdraw times to seconds.
const TRON_REVALIDATE_BUFFER_MS = 1000;

export type GetTronNativeProductPositionParams = GetPositionParams & {
    descriptor: StakingProductDescriptor;
    superRepresentatives: readonly TronSuperRepresentative[];
};

type GetPendingFirstFreezePositionParams = {
    descriptor: StakingProductDescriptor;
    pendingTransactions: readonly StakingPositionTransaction[];
};

const getPendingFirstFreezePosition = ({
    descriptor,
    pendingTransactions,
}: GetPendingFirstFreezePositionParams): StakingPosition => {
    const zeroByResource = { energy: ZERO_STAKING_AMOUNT, bandwidth: ZERO_STAKING_AMOUNT };

    return {
        productId: descriptor.id,
        status: 'activating',
        lockup: 'locked',
        balances: {
            staked: ZERO_STAKING_AMOUNT,
            pending: ZERO_STAKING_AMOUNT,
            unstaking: ZERO_STAKING_AMOUNT,
            withdrawable: ZERO_STAKING_AMOUNT,
            rewards: ZERO_STAKING_AMOUNT,
        },
        activations: [],
        unlocks: [],
        targets: [],
        operations: [],
        pendingTransactions,
        warnings: [],
        details: {
            kind: 'tron-staking',
            frozen: zeroByResource,
            delegated: zeroByResource,
            votingPower: ZERO_STAKING_AMOUNT,
            unallocatedVotingPower: ZERO_STAKING_AMOUNT,
            rewardClaimAvailableAt: null,
        },
        revalidateAt: null,
    };
};

export const getTronNativeProductPosition = ({
    descriptor,
    superRepresentatives,
    account,
    transactions,
}: GetTronNativeProductPositionParams): StakingPosition | null => {
    const { pendingTransactions } = getStakingPositionTransactions({
        transactions,
        getOperation: getTronStakingOperation,
    });

    // A first freeze confirms before the backend reports any frozen balance, so the pending
    // transaction alone makes the position until then.
    const isStakePending = isStakingOperationPending({ operation: 'stake', pendingTransactions });

    const stakingInfo = getParsedTronStakingInfo({ account });

    if (stakingInfo === null) {
        return isStakePending
            ? getPendingFirstFreezePosition({ descriptor, pendingTransactions })
            : null;
    }

    const nowMs = Date.now();

    const pendingBatches = stakingInfo.unstakingBatches
        .filter(({ availableAt }) => availableAt > nowMs)
        .toSorted((a, b) => a.availableAt - b.availableAt);

    const expiredBatches = stakingInfo.unstakingBatches.filter(
        ({ availableAt }) => availableAt <= nowMs,
    );

    const balances = getPositionBalances({
        stakingInfo,
        pendingBatches,
        expiredBatches,
    });

    const status = getStakingPositionStatus({ balances, isStakePending });

    if (
        !isStakePending &&
        Object.values(balances).every(amount => !isPositiveStakingAmount(amount))
    ) {
        return null;
    }

    const operations = getPositionOperations({
        operations: descriptor.operations,
        balances,
        stakingInfo,
        nowMs,
    });

    const targets = getPositionTargets({ votes: stakingInfo.votes, superRepresentatives });
    const unlocks = getPositionUnlocks({ pendingBatches });

    const { rewardClaimAvailableAt } = stakingInfo;

    const isClaimOnCooldown =
        isPositiveStakingAmount(balances.rewards) &&
        rewardClaimAvailableAt !== null &&
        rewardClaimAvailableAt > nowMs;

    const changesAt = [
        ...pendingBatches.map(({ availableAt }) => availableAt),
        ...(isClaimOnCooldown ? [rewardClaimAvailableAt] : []),
    ];

    const details: StakingPositionDetails = {
        kind: 'tron-staking',
        frozen: stakingInfo.frozenByResource,
        delegated: stakingInfo.delegatedByResource,
        votingPower: stakingInfo.votingPower,
        unallocatedVotingPower: stakingInfo.unallocatedVotingPower,
        rewardClaimAvailableAt: stakingInfo.rewardClaimAvailableAt,
    };

    const revalidateAt =
        changesAt.length === 0 ? null : Math.min(...changesAt) + TRON_REVALIDATE_BUFFER_MS;

    return {
        productId: descriptor.id,
        status,
        lockup: 'locked',
        balances,
        activations: [],
        unlocks,
        targets,
        operations,
        pendingTransactions,
        warnings: [],
        details,
        revalidateAt,
    };
};
