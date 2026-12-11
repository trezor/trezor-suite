import type { StakingPendingTransaction } from '@suite-common/earn-staking-common';
import type { AccountTransaction } from '@trezor/connect-common';

export const STAKING_PENDING_TRANSACTION_TTL_SECONDS = 15 * 60;

export type PendingAccountTransaction = AccountTransaction & { deadline?: number };

type ToPendingAccountTransactionParams = {
    pendingTransaction: StakingPendingTransaction;
    txid: string;
    blockHeight: number;
    blockTime: number;
    now: number;
};

export const toPendingAccountTransaction = ({
    pendingTransaction,
    txid,
    blockHeight,
    blockTime,
    now,
}: ToPendingAccountTransactionParams): PendingAccountTransaction => {
    const pendingAccountTransaction = {
        ...pendingTransaction,
        txid,
        blockTime: Math.floor(now / 1000),
        blockHeight: undefined,
    } satisfies PendingAccountTransaction;

    if (blockTime > 0) {
        const deadline =
            blockHeight + Math.ceil(STAKING_PENDING_TRANSACTION_TTL_SECONDS / blockTime);

        return { ...pendingAccountTransaction, deadline };
    }

    return pendingAccountTransaction;
};
