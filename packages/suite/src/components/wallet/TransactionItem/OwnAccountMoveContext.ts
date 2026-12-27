import { createContext } from 'react';

import { type AccountKey } from '@suite-common/wallet-types';

export type OwnAccountMove = {
    /** The name the user knows a network account's owner by, e.g. "Savings". */
    getAccountName: (accountKey: AccountKey) => string | undefined;
    /** The network accounts whose transactions the surrounding list shows. */
    listedAccountKeys: ReadonlySet<AccountKey>;
};

/**
 * Lets a list show a transfer between two of the user's own accounts as one row that names both,
 * e.g. "Main → Savings". The receiving side of such a transfer is the same transaction seen from
 * the other account, so a list that already shows the sending side leaves it out. Without a
 * provider a transfer stays two rows, each naming the other account, as before.
 */
export const OwnAccountMoveContext = createContext<OwnAccountMove | null>(null);
