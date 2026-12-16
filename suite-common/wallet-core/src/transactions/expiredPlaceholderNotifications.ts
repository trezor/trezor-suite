import {
    type NotificationEntry,
    type TransactionNotification,
    isTransactionNotification,
} from '@suite-common/toast-notifications';
import type { Account } from '@suite-common/wallet-types';

/** What an account refresh removed from the stored transactions: the merge's own rows. */
type RemovedTransaction = { txid: string; deadline?: number };

export type GetExpiredPlaceholderNotificationsParams = {
    account: Account;
    removedTransactions: readonly RemovedTransaction[];
    notifications: readonly NotificationEntry[];
};

// A placeholder carries a deadline, and the refresh removes it only once that deadline passed with
// the backend not holding the transaction: it never landed, so the notification that announced it
// as sent is stale. A pending transaction the backend reported itself has no deadline.
export const getExpiredPlaceholderNotifications = ({
    account,
    removedTransactions,
    notifications,
}: GetExpiredPlaceholderNotificationsParams): TransactionNotification[] => {
    const expiredTxids = new Set(
        removedTransactions
            .filter(transaction => transaction.deadline !== undefined)
            .map(({ txid }) => txid),
    );

    if (expiredTxids.size === 0) return [];

    return notifications.filter(
        (notification): notification is TransactionNotification =>
            isTransactionNotification(notification) &&
            notification.descriptor === account.descriptor &&
            notification.symbol === account.symbol &&
            expiredTxids.has(notification.txid),
    );
};
