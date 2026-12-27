import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { type AccountKey } from '@suite-common/wallet-types';

import { OwnAccountMoveContext } from '#src/components/wallet/TransactionItem/OwnAccountMoveContext';

import { MultichainAccountBadge } from '../history/MultichainAccountBadge';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountByAccountKey,
} from '../multichainAccounts/multichainAccountSelectors';

type OwnAccountMoveRowsProps = {
    /** The network accounts whose transactions the list inside shows. */
    listedAccountKeys: readonly AccountKey[];
    /** Rows that show an account say which multi-chain account, not which network account. */
    isAccountNamed?: boolean;
    children: ReactNode;
};

/**
 * Makes the transaction rows inside it show a move between two multi-chain accounts as one row
 * named after both, such as "Main → Savings", instead of one row per side.
 */
export const OwnAccountMoveRows = ({
    listedAccountKeys,
    isAccountNamed = false,
    children,
}: OwnAccountMoveRowsProps) => {
    const multichainAccountsByAccountKey = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountByAccountKey(state),
    );

    const renderAccountBadge = (accountKey: AccountKey) => {
        const account = multichainAccountsByAccountKey.get(accountKey);

        return account === undefined ? null : <MultichainAccountBadge account={account} />;
    };

    return (
        <OwnAccountMoveContext.Provider
            value={{
                getAccountName: accountKey => multichainAccountsByAccountKey.get(accountKey)?.name,
                listedAccountKeys: new Set(listedAccountKeys),
                renderAccountBadge: isAccountNamed ? renderAccountBadge : undefined,
            }}
        >
            {children}
        </OwnAccountMoveContext.Provider>
    );
};
