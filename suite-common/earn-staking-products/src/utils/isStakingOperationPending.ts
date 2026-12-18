import type {
    StakingOperation,
    StakingPositionTransaction,
} from '@suite-common/earn-staking-common';

export type IsStakingOperationPendingParams = {
    operation: StakingOperation;
    pendingTransactions: readonly StakingPositionTransaction[];
};

export const isStakingOperationPending = ({
    operation,
    pendingTransactions,
}: IsStakingOperationPendingParams): boolean =>
    pendingTransactions.some(transaction => transaction.operation === operation);
