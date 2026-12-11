import { type GetIsTorEnabledDep } from '@suite-common/suite-sync-types';
import { type Result, err, ok } from '@trezor/type-utils';

import { type GetWardRelayUrlDep } from './createGetWardRelayUrl';
import { type ResolveWardOwnerDep } from './createResolveWardOwner';
import {
    type CloseWardStoreParams,
    type GetWardStoreRowsParams,
    type OpenWardStoreParams,
    type OpenedWardStore,
    type UpsertWardStoreRowParams,
    type WardEvoluHostDep,
    type WardEvoluStore,
    type WardEvoluWard,
    type WardStorageErrorCode,
    type WardStorageHistoryEntry,
    type WardStorageRow,
} from './wardStorageTypes';
import {
    isWardId,
    isWardOwnerKey,
    isWardRowKey,
    isWardStorageTable,
    isWardStoreId,
    isWardToCounter,
} from './wardStorageValidation';

// wardd's process waits 30 s for an upsert and the main process 25 s, so the renderer gives up
// first and answers, rather than writing on after both stopped waiting.
const UPSERT_TIMEOUT_MS = 20_000;

type WardStorageAnswer<T> = Promise<Result<T, WardStorageErrorCode>>;

export type ReconnectWardRelaysParams = {
    isTorEnabled: boolean;
};

type PendingUpsert = {
    settled: Promise<unknown>;
    fail: () => void;
};

type OwnerEntry = {
    store: WardEvoluStore;
    /** Open stores, and stores being opened, so the instance outlives both. */
    storeIds: Set<string>;
    pendingUpserts: Set<PendingUpsert>;
};

type StoreHandle = {
    ownerKey: string;
    ward: WardEvoluWard;
    /** The store's last operation; the next one starts once it has settled. */
    queue: Promise<unknown>;
    isClosing: boolean;
};

type OwnerCloseReason = 'unused' | 'forgotten';

export type WardStorageDeps = WardEvoluHostDep &
    ResolveWardOwnerDep &
    GetWardRelayUrlDep &
    GetIsTorEnabledDep;

/**
 * wardd's store of each wallet, kept in the renderer: one Evolu database per WARD owner, with a
 * store per wallet (ward) that wardd opens in it. Every operation answers with a result, never
 * throws, and logs nothing.
 */
export type WardStorage = {
    /** Opens even when the database is only in memory; `upsert` refuses to write then. */
    open: (params: OpenWardStoreParams) => WardStorageAnswer<OpenedWardStore>;
    /** The history of the table's rows, which wardd reads a ward from (`getHistory`). */
    rows: (params: GetWardStoreRowsParams) => WardStorageAnswer<WardStorageHistoryEntry[]>;
    upsert: (params: UpsertWardStoreRowParams) => WardStorageAnswer<void>;
    /** Ignores unknown stores. The owner's last store closes its database. */
    close: (params: CloseWardStoreParams) => Promise<void>;
    /** Closes the owners no device in state derives any more, failing their pending upserts. */
    reconcileOwners: () => Promise<void>;
    /** Lets every owner sync again, through the relay for this Tor state. */
    reconnectRelays: (params: ReconnectWardRelaysParams) => void;
    /** Stops every owner syncing until `reconnectRelays`. */
    disconnectRelays: () => void;
    /** Moves every owner to the current relay after a settings change, unless disconnected. */
    refreshRelays: () => void;
};

export type WardStorageDep = {
    wardStorage: WardStorage;
};

export const createWardStorage = (deps: WardStorageDeps): WardStorage => {
    // Opens of one owner share one instance; a failed open is dropped so the next one retries.
    const owners = new Map<string, Promise<Result<OwnerEntry, WardStorageErrorCode>>>();
    const openedOwners = new Map<string, OwnerEntry>();
    // An owner's database takes one instance at a time, so a new one waits for the old to go.
    const ownerDisposals = new Map<string, Promise<void>>();
    const stores = new Map<string, StoreHandle>();
    const openingStoreIds = new Set<string>();
    // wardd's process closes a store whose open it stopped waiting for.
    const storeIdsClosedWhileOpening = new Set<string>();
    let isRelayDisconnected = false;
    let reconciling = Promise.resolve();
    let reconcileCount = 0;

    const attachRelay = (store: WardEvoluStore, isTorEnabled: boolean) => {
        const relayUrl = deps.getWardRelayUrl({ isTorEnabled });

        if (relayUrl === null) {
            store.detachRelay();
        } else {
            store.attachRelay({ relayUrl });
        }
    };

    const closeOwner = (ownerKey: string, entry: OwnerEntry, reason: OwnerCloseReason) => {
        if (openedOwners.get(ownerKey) !== entry) {
            return;
        }

        owners.delete(ownerKey);
        openedOwners.delete(ownerKey);

        entry.storeIds.forEach(storeId => {
            const handle = stores.get(storeId);

            if (handle?.ownerKey === ownerKey) {
                stores.delete(storeId);
                handle.ward.close();
            }
        });
        entry.storeIds.clear();

        // A forgotten owner's writes are failed at once: wardd must not count them as stored.
        if (reason === 'forgotten') {
            entry.pendingUpserts.forEach(pendingUpsert => pendingUpsert.fail());
        }

        const disposal = Promise.allSettled(
            [...entry.pendingUpserts].map(pendingUpsert => pendingUpsert.settled),
        )
            .then(() => entry.store.dispose())
            .catch(() => {})
            .finally(() => {
                if (ownerDisposals.get(ownerKey) === disposal) {
                    ownerDisposals.delete(ownerKey);
                }
            });

        ownerDisposals.set(ownerKey, disposal);
    };

    const releaseStoreId = (ownerKey: string, storeId: string) => {
        const entry = openedOwners.get(ownerKey);

        if (!entry) {
            return;
        }

        entry.storeIds.delete(storeId);

        if (entry.storeIds.size === 0) {
            closeOwner(ownerKey, entry, 'unused');
        }
    };

    // Opens still in flight are left out: each checks again once it is done.
    const reconcileOpenedOwners = async () => {
        for (const [ownerKey, entry] of [...openedOwners]) {
            const wardOwnerSecret = await deps.resolveWardOwner({ ownerKey }).catch(() => null);

            if (wardOwnerSecret === null) {
                closeOwner(ownerKey, entry, 'forgotten');
            }
        }
    };

    const reconcileOwners: WardStorage['reconcileOwners'] = () => {
        reconcileCount++;
        reconciling = reconciling.then(reconcileOpenedOwners).catch(() => {});

        return reconciling;
    };

    const openOwner = async (ownerKey: string): WardStorageAnswer<OwnerEntry> => {
        const reconcileCountAtStart = reconcileCount;

        await ownerDisposals.get(ownerKey);

        const wardOwnerSecret = await deps.resolveWardOwner({ ownerKey });

        if (wardOwnerSecret === null) {
            return err('unknown_owner');
        }

        const opened = await deps.wardEvoluHost.open({ wardOwnerSecret });

        if (!opened.success) {
            return opened;
        }

        const entry: OwnerEntry = {
            store: opened.payload,
            storeIds: new Set(),
            pendingUpserts: new Set(),
        };

        if (!isRelayDisconnected) {
            attachRelay(entry.store, deps.getIsTorEnabled());
        }

        openedOwners.set(ownerKey, entry);

        // The owner was resolved before a change of owners in state, which it may have missed.
        if (reconcileCount !== reconcileCountAtStart) {
            reconcileOwners();
        }

        return ok(entry);
    };

    const getOwner = (ownerKey: string) => {
        const existing = owners.get(ownerKey);

        if (existing) {
            return existing;
        }

        const opening = openOwner(ownerKey).catch(() => err('storage_unavailable' as const));

        owners.set(ownerKey, opening);
        opening.then(result => {
            if (!result.success && owners.get(ownerKey) === opening) {
                owners.delete(ownerKey);
            }
        });

        return opening;
    };

    // An owner can close while its open is awaited, when its last store closes or its device is
    // forgotten. One more try then gets a new instance, or learns that the owner is gone.
    const reserveOwner = async (
        ownerKey: string,
        storeId: string,
    ): WardStorageAnswer<OwnerEntry> => {
        for (let attempt = 0; attempt < 2; attempt++) {
            const owner = await getOwner(ownerKey);

            if (!owner.success) {
                return owner;
            }

            if (openedOwners.get(ownerKey) === owner.payload) {
                owner.payload.storeIds.add(storeId);

                return owner;
            }
        }

        return err('storage_unavailable');
    };

    const openStore = async ({
        storeId,
        ownerKey,
        wardId,
    }: OpenWardStoreParams): WardStorageAnswer<OpenedWardStore> => {
        const owner = await reserveOwner(ownerKey, storeId);

        if (!owner.success) {
            return owner;
        }

        const entry = owner.payload;
        const ward = await entry.store
            .openWard({ wardId })
            .catch(() => err('storage_unavailable' as const));

        if (!ward.success) {
            releaseStoreId(ownerKey, storeId);

            return ward;
        }

        if (storeIdsClosedWhileOpening.has(storeId)) {
            ward.payload.close();
            releaseStoreId(ownerKey, storeId);

            return err('unknown_store');
        }

        // The owner was forgotten while the ward loaded.
        if (!entry.storeIds.has(storeId)) {
            ward.payload.close();

            return err('unknown_owner');
        }

        stores.set(storeId, {
            ownerKey,
            ward: ward.payload,
            queue: Promise.resolve(),
            isClosing: false,
        });

        return ok({ persistence: entry.store.persistence });
    };

    const open: WardStorage['open'] = async params => {
        const { storeId, ownerKey, wardId } = params;

        if (!isWardStoreId(storeId) || !isWardOwnerKey(ownerKey) || !isWardId(wardId)) {
            return err('bad_request');
        }

        if (stores.has(storeId) || openingStoreIds.has(storeId)) {
            return err('bad_request');
        }

        openingStoreIds.add(storeId);

        try {
            return await openStore(params);
        } finally {
            openingStoreIds.delete(storeId);
            storeIdsClosedWhileOpening.delete(storeId);
        }
    };

    // One store's operations run in the order they came, each after the one before.
    const enqueue = <T>(
        storeId: string,
        operation: (handle: StoreHandle) => WardStorageAnswer<T> | Result<T, WardStorageErrorCode>,
    ): WardStorageAnswer<T> => {
        const handle = stores.get(storeId);

        if (!handle || handle.isClosing) {
            return Promise.resolve(err('unknown_store'));
        }

        const result: WardStorageAnswer<T> = handle.queue
            .then(() =>
                stores.get(storeId) === handle ? operation(handle) : err('unknown_store' as const),
            )
            .catch(() => err('storage_unavailable' as const));

        handle.queue = result;

        return result;
    };

    const upsertWithinBound = (
        entry: OwnerEntry,
        ward: WardEvoluWard,
        row: WardStorageRow,
    ): WardStorageAnswer<void> => {
        let settle: (result: Result<void, WardStorageErrorCode>) => void = () => {};
        const settled = new Promise<Result<void, WardStorageErrorCode>>(resolve => {
            settle = resolve;
        });
        const pendingUpsert: PendingUpsert = { settled, fail: () => settle(err('append_failed')) };
        const timer = setTimeout(pendingUpsert.fail, UPSERT_TIMEOUT_MS);

        entry.pendingUpserts.add(pendingUpsert);
        // A mutation Evolu refuses, such as one over its size limit, throws.
        Promise.resolve()
            .then(() => ward.upsert(row))
            .then(settle, () => settle(err('append_failed')));

        return settled.finally(() => {
            clearTimeout(timer);
            entry.pendingUpserts.delete(pendingUpsert);
        });
    };

    const rows: WardStorage['rows'] = ({ storeId, table }) => {
        if (!isWardStoreId(storeId) || !isWardStorageTable(table)) {
            return Promise.resolve(err('bad_request'));
        }

        return enqueue(storeId, handle => ok(handle.ward.getHistory(table)));
    };

    const upsert: WardStorage['upsert'] = ({ storeId, table, rowKey, toCounter, body }) => {
        if (
            !isWardStoreId(storeId) ||
            !isWardStorageTable(table) ||
            !isWardRowKey(rowKey) ||
            !isWardToCounter(toCounter) ||
            typeof body !== 'string'
        ) {
            return Promise.resolve(err('bad_request'));
        }

        return enqueue(storeId, handle => {
            const entry = openedOwners.get(handle.ownerKey);

            if (!entry) {
                return err('unknown_store');
            }

            // Memory alone does not keep a write, and wardd counts every stored row as kept.
            if (entry.store.persistence === 'NotPersisted') {
                return err('not_persisted');
            }

            return upsertWithinBound(entry, handle.ward, { table, rowKey, toCounter, body });
        });
    };

    const close: WardStorage['close'] = async ({ storeId }) => {
        if (openingStoreIds.has(storeId)) {
            storeIdsClosedWhileOpening.add(storeId);

            return;
        }

        const handle = stores.get(storeId);

        if (!handle || handle.isClosing) {
            return;
        }

        handle.isClosing = true;
        await handle.queue;

        if (stores.get(storeId) !== handle) {
            return;
        }

        stores.delete(storeId);
        handle.ward.close();
        releaseStoreId(handle.ownerKey, storeId);
    };

    const reconnectRelays: WardStorage['reconnectRelays'] = ({ isTorEnabled }) => {
        isRelayDisconnected = false;
        openedOwners.forEach(entry => attachRelay(entry.store, isTorEnabled));
    };

    const disconnectRelays: WardStorage['disconnectRelays'] = () => {
        isRelayDisconnected = true;
        openedOwners.forEach(entry => entry.store.detachRelay());
    };

    const refreshRelays: WardStorage['refreshRelays'] = () => {
        if (!isRelayDisconnected) {
            openedOwners.forEach(entry => attachRelay(entry.store, deps.getIsTorEnabled()));
        }
    };

    return {
        open,
        rows,
        upsert,
        close,
        reconcileOwners,
        reconnectRelays,
        disconnectRelays,
        refreshRelays,
    };
};

export const injectWardStorage = (services: any): WardStorageDep => ({
    wardStorage: services.wardStorage,
});
