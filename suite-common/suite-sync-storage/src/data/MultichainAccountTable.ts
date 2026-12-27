import { type Branded } from '@trezor/type-utils';

import { type SuiteSyncTable } from '../SuiteSyncTable';

export type SuiteSyncMultichainAccountId = string & Branded<'SuiteSyncMultichainAccountId'>;

/** The wallet is the owner of the storage, so the account number alone identifies the row. */
export const createSuiteSyncMultichainAccountId = (accountIndex: number) =>
    `multichainAccount-${accountIndex}` as SuiteSyncMultichainAccountId;

/**
 * What the user chose for one multi-chain account of a wallet: the network accounts with the same
 * account index, shown as one account. Everything but the index is optional, and null clears it.
 */
export type SuiteSyncMultichainAccount = {
    id: SuiteSyncMultichainAccountId;
    accountIndex: number;
    name: string | null;
    icon: string | null;
    colour: string | null;
    isArchived: boolean;
    isCreatedByUser: boolean;
    addedNetworkSymbols: string[];
    hiddenNetworkSymbols: string[];
    disabledAccountTypes: string[];
};

export type MultichainAccountTable = SuiteSyncTable<SuiteSyncMultichainAccount>;
