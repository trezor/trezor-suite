import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { isPending } from '@suite-common/wallet-utils';
import { Paragraph } from '@trezor/components';

import { TransactionListBody } from '#src/views/wallet/transactions/TransactionList/TransactionListBody';
import { useAccountsTransactions } from '#src/views/wallet/transactions/TransactionList/useAccountsTransactions';

import { TransactionSidePanelSelection } from './TransactionSidePanelSelection';
import { OwnAccountMoveRows } from '../move/OwnAccountMoveRows';

type RecentTransactionsProps = {
    accountKeys: readonly AccountKey[];
    /** Only this token's transfers. */
    contractAddress?: TokenAddress;
    limit: number;
    /** For a list over several multi-chain accounts: each row says which one it belongs to. */
    isAccountNamed?: boolean;
};

/**
 * The latest transactions of some network accounts, newest first across networks. A row opens the
 * side panel and leaves the user on the page they are on.
 */
export const RecentTransactions = ({
    accountKeys,
    contractAddress,
    limit,
    isAccountNamed = false,
}: RecentTransactionsProps) => {
    const networkAccounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const { transactions, isLoading } = useAccountsTransactions({
        accountKeys: [...accountKeys],
        contractAddress,
        page: 1,
        perPage: limit,
        isAllRequested: false,
        order: 'time',
    });

    const latest = transactions.slice(0, limit);
    const accounts = networkAccounts.filter(({ key }) => accountKeys.includes(key));

    return (
        <OwnAccountMoveRows listedAccountKeys={accountKeys} isAccountNamed={isAccountNamed}>
            <TransactionSidePanelSelection>
                <TransactionListBody
                    isLoading={isLoading && latest.length === 0}
                    hasNoSearchResults={false}
                    pendingTxs={latest.filter(isPending)}
                    confirmedTxs={latest.filter(transaction => !isPending(transaction))}
                    accounts={accounts}
                    order="time"
                    isAccountShown={isAccountNamed}
                    customNoTransactions={
                        <Paragraph typographyStyle="body-md" color="contentSecondary">
                            <Translation id="TR_NS_NO_ACTIVITY" />
                        </Paragraph>
                    }
                />
            </TransactionSidePanelSelection>
        </OwnAccountMoveRows>
    );
};
