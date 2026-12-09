import { type EvmTransactionPurpose } from '@suite-common/wallet-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

import { getWalletEvmTransactionPurpose } from './ethUtils';
import { isPending, isSignedByAccount } from './transactionUtils';

export type EvmPendingTxStatus = 'pending' | 'confirmed' | 'failed';

export interface TrackedEvmTransaction {
    transaction: WalletAccountTransaction;
    isReplacement: boolean;
}

interface FindTrackedEvmTransactionParams {
    transactions: WalletAccountTransaction[];
    txid: string;
    nonce?: number;
}

export const findTrackedEvmTransaction = ({
    transactions,
    txid,
    nonce,
}: FindTrackedEvmTransactionParams): TrackedEvmTransaction | undefined => {
    const originalTransaction = transactions.find(transaction => transaction.txid === txid);

    const trackedNonce = originalTransaction?.ethereumSpecific?.nonce ?? nonce;
    if (trackedNonce === undefined || (originalTransaction && !isPending(originalTransaction))) {
        return originalTransaction && { transaction: originalTransaction, isReplacement: false };
    }

    let pending: WalletAccountTransaction | undefined;
    let pendingGasPrice = new BigNumber(-1);
    for (const transaction of transactions) {
        const { ethereumSpecific } = transaction;
        if (ethereumSpecific?.nonce !== trackedNonce || !isSignedByAccount(transaction)) {
            continue;
        }

        if (!isPending(transaction)) {
            return { transaction, isReplacement: transaction.txid !== txid };
        }

        const gasPrice = new BigNumber(
            ethereumSpecific.maxFeePerGas ?? ethereumSpecific.gasPrice ?? 0,
        );
        if (gasPrice.gt(pendingGasPrice)) {
            pending = transaction;
            pendingGasPrice = gasPrice;
        }
    }

    const transaction = pending ?? originalTransaction;

    return transaction && { transaction, isReplacement: transaction.txid !== txid };
};

type GetEvmPendingTxStatusParams = {
    txid: string | null;
    trackedTransaction?: TrackedEvmTransaction;
    expectedPurpose: EvmTransactionPurpose;
};

export const getEvmPendingTxStatus = ({
    txid,
    trackedTransaction,
    expectedPurpose,
}: GetEvmPendingTxStatusParams): EvmPendingTxStatus | null => {
    if (!txid) return null;

    if (!trackedTransaction || isPending(trackedTransaction.transaction)) {
        return 'pending';
    }

    // Only a replacement needs checking: a transaction confirmed under the tracked txid can only
    // carry the calldata that was signed, while a replacement is a different transaction that
    // merely reuses the nonce.
    const didOperationChange =
        trackedTransaction.isReplacement &&
        getWalletEvmTransactionPurpose(trackedTransaction.transaction) !== expectedPurpose;

    if (trackedTransaction.transaction.type === 'failed' || didOperationChange) {
        return 'failed';
    }

    return 'confirmed';
};
