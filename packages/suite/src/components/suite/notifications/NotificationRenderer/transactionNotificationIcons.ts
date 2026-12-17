import { type TransactionNotificationType } from '@suite-common/toast-notifications';
import { type TransactionDisplayIcon } from '@suite-common/wallet-core';
import { type IconComponent } from '@trezor/components';
import {
    ArrowDownIcon,
    ArrowUpIcon,
    ArrowsDownUpIcon,
    CheckCircleIcon,
    FileCodeIcon,
    PiggyBankIcon,
} from '@trezor/icons';

import { getTransactionDisplayIconComponent } from '#src/utils/wallet/transactionIconUtils';

// What a notification shows while its transaction is not in the store, e.g. right after it was
// broadcast. Once the transaction is known, its notification shows the icon of its list row.
export const TRANSACTION_NOTIFICATION_ICONS = {
    'tx-received': ArrowDownIcon,
    'tx-sent': ArrowUpIcon,
    'raw-tx-sent': ArrowUpIcon,
    'tx-confirmed': CheckCircleIcon,
    'tx-staked': PiggyBankIcon,
    'tx-unstaked': PiggyBankIcon,
    'tx-claimed': PiggyBankIcon,
    'tx-withdrawn': PiggyBankIcon,
    'tx-voted': PiggyBankIcon,
    'tx-yield-deposit': PiggyBankIcon,
    'tx-yield-withdraw': PiggyBankIcon,
    'tx-yield-claim': PiggyBankIcon,
    'tx-approved': FileCodeIcon,
    'tx-revoked': FileCodeIcon,
    'tx-exchange': ArrowsDownUpIcon,
    'tx-wrap': ArrowsDownUpIcon,
    'tx-unwrap': ArrowsDownUpIcon,
} as const satisfies Record<TransactionNotificationType, IconComponent>;

export type GetTransactionNotificationIconParams = {
    notificationType: TransactionNotificationType;
    /** The icon the classifier gave the transaction, when the transaction is in the store. */
    displayIcon?: TransactionDisplayIcon;
};

export const getTransactionNotificationIcon = ({
    notificationType,
    displayIcon,
}: GetTransactionNotificationIconParams): IconComponent => {
    // A confirmation says that the transaction went through, whatever the transaction was.
    if (notificationType === 'tx-confirmed' || displayIcon === undefined) {
        return TRANSACTION_NOTIFICATION_ICONS[notificationType];
    }

    return getTransactionDisplayIconComponent(displayIcon);
};
