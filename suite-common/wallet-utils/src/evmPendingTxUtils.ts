import {
    type EvmTransactionPurpose,
    type WalletAccountTransaction,
} from '@suite-common/wallet-types';
import { BigNumber } from '@trezor/utils';

import { getWalletEvmTransactionPurpose } from './ethUtils';
import { isPending, isSignedByAccount } from './transactionUtils';

export type EvmPendingTxStatus = 'pending' | 'confirmed' | 'failed';

/** The call an EVM transaction makes: where it goes, with what calldata and what native value. */
export interface EvmOperation {
    to: string;
    data?: string;
    // In wei, as a decimal or a hex quantity.
    value?: string;
}

const normalizeCalldata = (data: string | undefined) => {
    const hex = (data ?? '').toLowerCase();

    return hex.startsWith('0x') ? hex.slice(2) : hex;
};

export const getEvmTransactionOperation = (
    transaction: Pick<WalletAccountTransaction, 'targets' | 'details' | 'ethereumSpecific'>,
): EvmOperation | null => {
    const [output] = transaction.details.vout;
    // Use the contract output rather than a display target derived from token transfers.
    const to = output?.addresses?.[0] ?? transaction.targets[0]?.addresses?.[0];

    if (to === undefined) {
        return null;
    }

    return { to, data: transaction.ethereumSpecific?.data, value: output?.value };
};

export const isSameEvmOperation = (operation: EvmOperation, other: EvmOperation): boolean =>
    operation.to.toLowerCase() === other.to.toLowerCase() &&
    normalizeCalldata(operation.data) === normalizeCalldata(other.data) &&
    new BigNumber(operation.value || 0).eq(other.value || 0);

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
    // When given, a replacement has to make exactly this call, not just one of the same purpose.
    expectedOperation?: EvmOperation;
};

type IsExpectedEvmOperationParams = {
    transaction: WalletAccountTransaction;
    expectedPurpose: EvmTransactionPurpose;
    expectedOperation?: EvmOperation;
};

const isExpectedEvmOperation = ({
    transaction,
    expectedPurpose,
    expectedOperation,
}: IsExpectedEvmOperationParams) => {
    if (expectedOperation === undefined) {
        return getWalletEvmTransactionPurpose(transaction) === expectedPurpose;
    }

    const operation = getEvmTransactionOperation(transaction);

    return operation !== null && isSameEvmOperation(operation, expectedOperation);
};

type GetEvmReplacementTxidParams = {
    trackedTransaction?: TrackedEvmTransaction;
    expectedOperation: EvmOperation;
};

/** The hash to follow once a replacement is known to make the very call that was submitted. */
export const getEvmReplacementTxid = ({
    trackedTransaction,
    expectedOperation,
}: GetEvmReplacementTxidParams): string | undefined => {
    if (!trackedTransaction?.isReplacement) {
        return undefined;
    }

    const operation = getEvmTransactionOperation(trackedTransaction.transaction);

    return operation !== null && isSameEvmOperation(operation, expectedOperation)
        ? trackedTransaction.transaction.txid
        : undefined;
};

export const getEvmPendingTxStatus = ({
    txid,
    trackedTransaction,
    expectedPurpose,
    expectedOperation,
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
        !isExpectedEvmOperation({
            transaction: trackedTransaction.transaction,
            expectedPurpose,
            expectedOperation,
        });

    if (trackedTransaction.transaction.type === 'failed' || didOperationChange) {
        return 'failed';
    }

    return 'confirmed';
};
