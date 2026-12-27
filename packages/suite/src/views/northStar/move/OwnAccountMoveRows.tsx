import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { type AccountKey } from '@suite-common/wallet-types';

import { OwnAccountMoveContext } from '#src/components/wallet/TransactionItem/OwnAccountMoveContext';

import {
    type MultichainAccountsRootState,
    selectMultichainAccountByAccountKey,
} from '../multichainAccounts/multichainAccountSelectors';

type OwnAccountMoveRowsProps = {
    /** The network accounts whose transactions the list inside shows. */
    listedAccountKeys: readonly AccountKey[];
    children: ReactNode;
};

/**
 * Makes the transaction rows inside it show a move between two multi-chain accounts as one row
 * named after both, such as "Main → Savings", instead of one row per side.
 */
export const OwnAccountMoveRows = ({ listedAccountKeys, children }: OwnAccountMoveRowsProps) => {
    const multichainAccountsByAccountKey = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountByAccountKey(state),
    );

    return (
        <OwnAccountMoveContext.Provider
            value={{
                getAccountName: accountKey => multichainAccountsByAccountKey.get(accountKey)?.name,
                listedAccountKeys: new Set(listedAccountKeys),
            }}
        >
            {children}
        </OwnAccountMoveContext.Provider>
    );
};
