/**
 * The names a WARD store gives its data in Evolu, stated without Evolu. Replicas of one WARD owner
 * exchange rows by table and column name, so every store of a wallet, whichever process and
 * Evolu version it runs in, declares exactly these.
 *
 * Two derivations have to agree as well:
 * - A row's id is Evolu's `createIdFromString(rowKey)` without a namespace. Evolu 8.30 added an
 *   optional namespace, which would change every id.
 * - The Evolu owner comes from the 32-byte WARD owner secret through the SLIP-21 labels
 *   `OwnerIdBytes`, `OwnerEncryptionKey` and `OwnerWriteKey`, without the `Evolu` prefix Evolu's
 *   own `createAppOwner` uses.
 */

export const WARD_STORE_TABLES = ['wardLink', 'wardAttestation'] as const;

export type WardStoreTable = (typeof WARD_STORE_TABLES)[number];

export const WARD_STORE_COLUMNS = ['wardId', 'toCounter', 'body'] as const;

export type WardStoreColumn = (typeof WARD_STORE_COLUMNS)[number];

/**
 * A WARD store's Evolu schema, for `satisfies`: exactly these tables, each with `id` and exactly
 * these columns.
 */
export type WardStoreSchemaShape = {
    readonly [Table in WardStoreTable]: { readonly [Column in 'id' | WardStoreColumn]: unknown };
};
