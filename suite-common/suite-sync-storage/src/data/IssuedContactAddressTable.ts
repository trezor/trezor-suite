import type { NetworkSymbol } from '@trezor/network-module-types';
import { type Branded } from '@trezor/type-utils';

import { type SuiteSyncTable } from '../SuiteSyncTable';

export type SuiteSyncIssuedContactAddressId = string & Branded<'SuiteSyncIssuedContactAddressId'>;

export type CreateSuiteSyncIssuedContactAddressIdParams = {
    address: string;
    networkSymbol: NetworkSymbol;
};

// Derived from the address alone, so an address has one row and goes to one contact. The network
// is part of it because testnet and regtest derive the same legacy and P2SH strings.
export const createSuiteSyncIssuedContactAddressId = ({
    address,
    networkSymbol,
}: CreateSuiteSyncIssuedContactAddressIdParams) =>
    `${address}-${networkSymbol}` as SuiteSyncIssuedContactAddressId;

/**
 * A receive address the wallet gave to a contact. Rows are never deleted: an address with a row is
 * never given to anyone again.
 */
export type SuiteSyncIssuedContactAddress = {
    id: SuiteSyncIssuedContactAddressId;
    /** The requester the address went to. */
    contactId: string;
    networkSymbol: NetworkSymbol;
    slip44: number;
    address: string;
    /** Full derivation path; ties the row to its account and lets fresh-address selection skip it. */
    path: string;
    /**
     * The contact identity's BIP-340 signature over the address and `slip44`, hex. It lets Suite
     * send the address again without the Trezor.
     */
    signature: string;
    /** In seconds. */
    issuedAt: number;
    /** When an answer carrying the address last went out in full, in seconds. */
    sentAt: number | null;
};

export type IssuedContactAddressTable = SuiteSyncTable<SuiteSyncIssuedContactAddress>;
