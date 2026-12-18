import { type Branded } from '@trezor/type-utils';

import { type SuiteSyncTable } from '../SuiteSyncTable';

export type SuiteSyncContactId = string & Branded<'SuiteSyncContactId'>;

/** One row per contact identity, so two Suites adding the same contact write the same row. */
export const createSuiteSyncContactId = (contactId: string) => contactId as SuiteSyncContactId;

/**
 * Someone the wallet pays by name. `contactId` is the `contact1…` encoding of the contact's identity
 * key; `name` is what the wallet's Trezor shows for it.
 */
export type SuiteSyncContact = {
    id: SuiteSyncContactId;
    contactId: string;
    name: string;
    /**
     * The wallet's Trezor's code that binds `name` to the contact's key, hex. The Trezor shows the
     * name for a payment to the contact only with it. It is the same on every Trezor with the
     * wallet's seed and passphrase, and it is not secret.
     */
    mac: string | null;
    /** A removed contact stays as a deleted row, so the removal syncs too. */
    isDeleted: boolean;
};

export type ContactTable = SuiteSyncTable<SuiteSyncContact>;
