import { type Target } from '@suite-common/wallet-core';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

type TransactionType = WalletAccountTransaction['type'];

const isReceived = (target: Target, transactionType: TransactionType) =>
    target.type === 'target' ? transactionType === 'recv' : target.payload.type === 'recv';

export type SortTargetsReceivedFirstParams = {
    targets: Target[];
    transactionType: TransactionType;
};

/**
 * Puts what the account received before what it paid, as the amount lines of the transaction
 * classifier do, so a swap reads the same in the row as everywhere else. The order within each
 * group stays as it was.
 */
export const sortTargetsReceivedFirst = ({
    targets,
    transactionType,
}: SortTargetsReceivedFirstParams) =>
    targets.toSorted(
        (a, b) => Number(isReceived(b, transactionType)) - Number(isReceived(a, transactionType)),
    );
