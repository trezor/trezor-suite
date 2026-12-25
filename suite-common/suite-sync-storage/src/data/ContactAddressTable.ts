import type { NetworkSymbol } from '@trezor/network-module-types';
import { type Branded } from '@trezor/type-utils';

import { type SuiteSyncTable } from '../SuiteSyncTable';

export type SuiteSyncContactAddressId = string & Branded<'SuiteSyncContactAddressId'>;

type CreateSuiteSyncContactAddressIdParams = {
    contactId: string;
    networkSymbol: NetworkSymbol;
    address: string;
};

// The network is part of the key because testnet and regtest share their legacy and P2SH addresses.
// The contact is, so that a row claiming the same address for one contact cannot replace another's.
export const createSuiteSyncContactAddressId = ({
    contactId,
    networkSymbol,
    address,
}: CreateSuiteSyncContactAddressIdParams) =>
    `${contactId}-${networkSymbol}-${address}` as SuiteSyncContactAddressId;

/** An address that a contact's Trezor signed as the contact's own. */
export type SuiteSyncContactAddress = {
    id: SuiteSyncContactAddressId;
    contactId: string;
    networkSymbol: NetworkSymbol;
    /** The SLIP-44 coin type as signed. Testnet and regtest share one, so it does not name the network. */
    slip44: number;
    address: string;
    /**
     * The contact identity's BIP-340 signature over `slip44` and `address`, hex. Null once the
     * address is removed, and then it must not be paid. The row stays, so that the removal syncs.
     */
    signature: string | null;
    /** Whether the wallet paid the address. Once set, it stays, even if the address is removed. */
    isPaid: boolean;
};

export type ContactAddressTable = SuiteSyncTable<SuiteSyncContactAddress>;
