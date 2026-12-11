import { type Result } from '@trezor/type-utils';

/**
 * wardd's two tables: one row per link of a ward's log, one per attestation of its WM head.
 * Every store of a WARD owner holds rows under exactly these names.
 */
export const WARD_STORAGE_TABLES = ['wardLink', 'wardAttestation'] as const;

export type WardStorageTable = (typeof WARD_STORAGE_TABLES)[number];

/** Evolu's `DevicePersistence`. In the renderer it is `Unknown` (OPFS) or `NotPersisted` (memory). */
export type WardStoragePersistence = 'Unknown' | 'NotPersisted' | 'Persisted';

/**
 * Why the renderer refused a request. Codes only: an answer never carries an owner key, a ward
 * id, a row or an Evolu error.
 */
export type WardStorageErrorCode =
    | 'bad_request'
    | 'unknown_owner'
    | 'unknown_store'
    | 'storage_unavailable'
    | 'not_persisted'
    | 'append_failed';

export type OpenWardStoreParams = {
    /** Chosen by wardd's process, so it can close a store whose open it gave up on. */
    storeId: string;
    /** The hex SHA-256 of the lower-case WARD owner secret, which wardd keys its stores by. */
    ownerKey: string;
    /** Lower-case hex. */
    wardId: string;
};

export type OpenedWardStore = {
    persistence: WardStoragePersistence;
};

export type GetWardStoreRowsParams = {
    storeId: string;
    table: WardStorageTable;
};

export type WardStorageRow = {
    table: WardStorageTable;
    /** wardd's `linkId` or `attestationId`: 32 hex characters. */
    rowKey: string;
    toCounter: number;
    /** The link or attestation as JSON, opaque here. */
    body: string;
};

export type UpsertWardStoreRowParams = WardStorageRow & {
    storeId: string;
};

/** The columns whose history wardd reads. */
export type WardStorageHistoryColumn = 'body' | 'wardId';

/**
 * One value written to a row's `body` or `wardId`, as the owner's database keeps it in its
 * history. wardd reads a ward from the history, not from the current rows: any holder of the owner
 * key can rewrite a row, mark it deleted or move it to another wallet, and only the history still
 * has the genuine record.
 */
export type WardStorageHistoryEntry = {
    /** The row's id: Evolu's 16 id bytes as lower-case hex. */
    id: string;
    column: WardStorageHistoryColumn;
    /** Only string values: no other value can name a wallet or be a record's body. */
    value: string;
};

export type CloseWardStoreParams = {
    storeId: string;
};

export type OpenWardParams = {
    wardId: string;
};

/** One ward's rows in a WARD owner's database, and their history, kept loaded while open. */
export type WardEvoluWard = {
    /**
     * Every value ever written to the `body` and `wardId` of a row of `table`, oldest first, for
     * every ward of the owner: wardd takes the bodies of the rows that ever named its ward.
     */
    getHistory: (table: WardStorageTable) => WardStorageHistoryEntry[];
    /**
     * Stores the row: an identical row is left as it is, and a deleted one is restored. Resolves
     * once the row is stored and reads back with this body.
     */
    upsert: (row: WardStorageRow) => Promise<Result<void, 'append_failed'>>;
    close: () => void;
};

export type AttachWardRelayParams = {
    /** Suite Sync's relay URL, http(s). */
    relayUrl: string;
};

/** The Evolu database of one WARD owner. */
export type WardEvoluStore = {
    persistence: WardStoragePersistence;
    openWard: (params: OpenWardParams) => Promise<Result<WardEvoluWard, 'storage_unavailable'>>;
    /** Replaces the relay the owner syncs through. An invalid URL leaves it without one. */
    attachRelay: (params: AttachWardRelayParams) => void;
    detachRelay: () => void;
    /** Keeps the data; frees the database for the next instance of the owner. */
    dispose: () => Promise<void>;
};

export type OpenWardEvoluStoreParams = {
    /** Never kept beyond the open: the store holds the Evolu owner derived from it. */
    wardOwnerSecret: string;
};

/** Opens WARD owners' Evolu databases; the Evolu side of `WardStorage`. */
export type WardEvoluHost = {
    open: (
        params: OpenWardEvoluStoreParams,
    ) => Promise<Result<WardEvoluStore, 'storage_unavailable'>>;
};

export type WardEvoluHostDep = {
    wardEvoluHost: WardEvoluHost;
};
