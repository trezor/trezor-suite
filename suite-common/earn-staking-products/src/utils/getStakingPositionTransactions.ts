import {
    type StakingOperation,
    type StakingPositionTransaction,
    type StakingTransaction,
    isPendingStakingTransaction,
} from '@suite-common/earn-staking-common';

export type GetStakingOperation = (transaction: StakingTransaction) => StakingOperation | undefined;

type GetStakingPositionTransactionsParams = {
    transactions: readonly StakingTransaction[];
    /** The operation a transaction of the network stands for; undefined for one that stakes nothing. */
    getOperation: GetStakingOperation;
};

export type StakingPositionTransactions = {
    transactions: StakingPositionTransaction[];
    pendingTransactions: StakingPositionTransaction[];
};

// The staking transactions of an account as the product reads them, in the order the account
// lists them, and the pending ones among them.
export const getStakingPositionTransactions = ({
    transactions,
    getOperation,
}: GetStakingPositionTransactionsParams): StakingPositionTransactions => {
    const stakingTransactions: StakingPositionTransaction[] = [];
    const pendingTransactions: StakingPositionTransaction[] = [];

    for (const transaction of transactions) {
        const operation = getOperation(transaction);

        if (operation === undefined) continue;

        const stakingTransaction = { txid: transaction.txid, operation };

        stakingTransactions.push(stakingTransaction);

        if (isPendingStakingTransaction(transaction)) {
            pendingTransactions.push(stakingTransaction);
        }
    }

    return { transactions: stakingTransactions, pendingTransactions };
};
