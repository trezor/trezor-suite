import { useMemo } from 'react';

import { selectIsTransactionStoreActive } from '@suite/transaction-store';
import { type Account, type WalletAccountTransaction } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { MultiAccountTransactionList } from './MultiAccountTransactionList';
import { StoredTransactionList } from './StoredTransactionList';

type SingleAccountTransactionListProps = {
    symbol: WalletAccountTransaction['symbol'];
    account: Account;
    isExportable?: boolean;
};

const ReduxTransactionList = ({
    account,
    symbol,
    isExportable = true,
}: SingleAccountTransactionListProps) => {
    const accounts = useMemo(() => [account], [account]);

    return (
        <MultiAccountTransactionList
            key={account.key}
            accounts={accounts}
            symbol={symbol}
            isAccountShown={false}
            isBumpFeeAllowed
            isExportable={isExportable}
            knownTotal={account.history.total}
            data-testid="@wallet/accounts/transaction-list"
        />
    );
};

export const SingleAccountTransactionList = (props: SingleAccountTransactionListProps) => {
    // Read from the transaction store only while its Debug settings switch is on.
    const isTransactionStoreActive = useSelector(selectIsTransactionStoreActive);

    return isTransactionStoreActive ? (
        <StoredTransactionList key={props.account.key} account={props.account} />
    ) : (
        <ReduxTransactionList {...props} />
    );
};
