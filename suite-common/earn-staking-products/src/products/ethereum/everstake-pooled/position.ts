import {
    type GetPositionParams,
    type StakingPosition,
    type StakingProductId,
} from '@suite-common/earn-staking-common';

import {
    findEverstakePoolByAccount,
    getEthereumEverstakePooledProductTransactions,
    getEverstakeInstantFills,
    getEverstakeLatestTxBlockTimeByOperation,
    getEverstakePoolBalances,
    getPeriodEnd,
    getPositionActivations,
    getPositionOperations,
    getPositionTargets,
    getPositionUnlocks,
    isEverstakeStakeQueued,
} from './utils';
import { getStakingPositionStatus } from '../../../utils/getStakingPositionStatus';
import { isStakingOperationPending } from '../../../utils/isStakingOperationPending';

export type GetEthereumEverstakePooledPositionParams = GetPositionParams & {
    productId: StakingProductId;
    poolAddress: string;
    withdrawTreasuryAddress: string;
    accountingAddress: string;
};

export const getEthereumEverstakePooledProductPosition = ({
    productId,
    poolAddress,
    withdrawTreasuryAddress,
    accountingAddress,
    account,
    productInfo,
    transactions,
}: GetEthereumEverstakePooledPositionParams): StakingPosition | null => {
    const pool = findEverstakePoolByAccount(account);
    const addresses = { poolAddress, accountingAddress };

    const { pendingTransactions } = getEthereumEverstakePooledProductTransactions({
        transactions,
        ...addresses,
    });

    const isStakePending = isStakingOperationPending({ operation: 'stake', pendingTransactions });

    if (pool === undefined && !isStakePending) {
        return null;
    }

    const balances = getEverstakePoolBalances({ pool });
    const status = getStakingPositionStatus({ balances, isStakePending });

    const operations = getPositionOperations({ balances, pendingTransactions });

    // Each period starts at the confirmed mined transaction of its operation, as legacy estimated.
    const stakeStartedAt = getEverstakeLatestTxBlockTimeByOperation({
        operation: 'stake',
        transactions,
        addresses,
    });

    const activations = getPositionActivations({
        balances,
        startedAt: pool !== undefined && isEverstakeStakeQueued(pool) ? stakeStartedAt : null,
        availableAt: getPeriodEnd({
            startedAt: stakeStartedAt,
            periodDays: productInfo?.entryPeriodDays ?? null,
        }),
    });

    const unlocks = getPositionUnlocks({
        balances,
        availableAt: getPeriodEnd({
            startedAt: getEverstakeLatestTxBlockTimeByOperation({
                operation: 'unstake',
                transactions,
                addresses,
            }),
            periodDays: productInfo?.exitPeriodDays ?? null,
        }),
    });

    const targets = getPositionTargets({ pool, poolAddress, balances });

    const instantFills = getEverstakeInstantFills({
        transactions,
        accountAddress: account.descriptor,
        poolAddress,
        withdrawTreasuryAddress,
    });

    return {
        productId,
        status,
        lockup: 'locked',
        balances,
        activations,
        unlocks,
        targets,
        operations,
        pendingTransactions,
        warnings: [],
        details: { kind: 'everstake-pooled', instantFills },
        revalidateAt: null,
    };
};
