import { type TransactionNotificationType } from '@suite-common/toast-notifications';
import {
    getTransactionDisplay,
    selectAccounts,
    selectIsPhishingTransaction,
    selectTransactionByAccountKeyAndTxid,
} from '@suite-common/wallet-core';
import { findAccountsByDescriptor, findAccountsByNetwork } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { getTransactionNotificationIcon } from './transactionNotificationIcons';

type UseTransactionNotificationIconParams = {
    type: TransactionNotificationType;
    txid: string;
    descriptor: string;
    symbol: NetworkSymbol;
};

/**
 * The icon of a transaction notification: the one its list row shows, from the same classifier,
 * or the icon of the notification type while the transaction is not in the store yet.
 */
export const useTransactionNotificationIcon = ({
    type,
    txid,
    descriptor,
    symbol,
}: UseTransactionNotificationIconParams) => {
    const accounts = useSelector(selectAccounts);
    const account = findAccountsByDescriptor(
        descriptor,
        findAccountsByNetwork(symbol, accounts),
    ).at(0);
    const accountKey = account?.key ?? null;

    const transaction = useSelector(state =>
        selectTransactionByAccountKeyAndTxid(state, accountKey, txid),
    );
    const isSuspicious = useSelector(state =>
        accountKey === null
            ? false
            : selectIsPhishingTransaction(state, txid, accountKey).isPhishing,
    );

    const display = transaction
        ? getTransactionDisplay({ transaction, isSuspicious, accountTokens: account?.tokens })
        : undefined;

    return getTransactionNotificationIcon({ notificationType: type, displayIcon: display?.icon });
};
