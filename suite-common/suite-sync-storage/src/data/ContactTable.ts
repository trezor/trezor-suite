import { type Branded } from '@trezor/type-utils';

import { type SuiteSyncTable } from '../SuiteSyncTable';

export type SuiteSyncContactId = string & Branded<'SuiteSyncContactId'>;

// One row per contact ID, so two Suites that add the same contact write the same row.
export const createSuiteSyncContactId = (contactId: string) => contactId as SuiteSyncContactId;

/** Someone the wallet pays by name. */
export type SuiteSyncContact = {
    id: SuiteSyncContactId;
    /** The contact's identity, the lower-case `contact1…` that their Trezor shows. */
    contactId: string;
    /** Null once the contact is removed. The row stays, so that the removal syncs. */
    name: string | null;
    /**
     * The code by which the wallet's Trezor recognizes that its user confirmed `name` for this
     * contact, hex. Null when there is none, or when this Suite does not know its kind.
     */
    mac: string | null;
    /**
     * The kind and version of what authorized `name`. The table sets it from `mac` on every write.
     * A value this Suite does not know comes from a newer Suite.
     */
    authorizationKind: string | null;
};

export type ContactTable = SuiteSyncTable<SuiteSyncContact>;
