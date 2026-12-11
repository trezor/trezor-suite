import type {
    StakingNetworkType,
    StakingPendingTransaction,
} from '@suite-common/earn-staking-common';
import {
    CARDANO_BLOCK_TIME_SECONDS,
    getPendingTransactionDeadline,
} from '@suite-common/wallet-utils';
import type { AccountTransaction } from '@trezor/connect-common';

export type PendingAccountTransaction = AccountTransaction & { deadline?: number };

// The block interval of a network whose fee info reports none.
const KNOWN_BLOCK_TIME_SECONDS: Partial<Record<StakingNetworkType, number>> = {
    cardano: CARDANO_BLOCK_TIME_SECONDS,
};

type ToPendingAccountTransactionParams = {
    pendingTransaction: StakingPendingTransaction;
    networkType: StakingNetworkType;
    txid: string;
    blockHeight: number;
    blockTime: number;
    now: number;
};

const getDeadline = ({
    pendingTransaction,
    networkType,
    blockHeight,
    blockTime,
}: Omit<ToPendingAccountTransactionParams, 'txid' | 'now'>): number | undefined => {
    if (pendingTransaction.deadline !== undefined) {
        return pendingTransaction.deadline;
    }

    const blockTimeSeconds = blockTime > 0 ? blockTime : KNOWN_BLOCK_TIME_SECONDS[networkType];

    if (blockHeight > 0 && blockTimeSeconds !== undefined) {
        return getPendingTransactionDeadline({ blockHeight, blockTimeSeconds });
    }

    return undefined;
};

export const toPendingAccountTransaction = ({
    pendingTransaction,
    networkType,
    txid,
    blockHeight,
    blockTime,
    now,
}: ToPendingAccountTransactionParams): PendingAccountTransaction => {
    const { deadline: _kitDeadline, ...placeholder } = pendingTransaction;
    const deadline = getDeadline({ pendingTransaction, networkType, blockHeight, blockTime });

    const pendingAccountTransaction = {
        ...placeholder,
        txid,
        blockTime: Math.floor(now / 1000),
        blockHeight: undefined,
    } satisfies PendingAccountTransaction;

    if (deadline !== undefined) {
        return { ...pendingAccountTransaction, deadline };
    }

    return pendingAccountTransaction;
};
