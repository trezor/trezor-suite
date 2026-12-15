import {
    type AppOwner,
    type Evolu,
    NonNegativeInt,
    RelayUrlFromString,
    type Run,
    type SqliteBoolean,
    bytesToHex,
    createEvolu,
    createIdFromString,
    type createOwnerWebSocketTransport,
    createQueryBuilder,
    sqliteFalse,
} from '@evolu/common';
import { type EvoluDeps } from '@evolu/common/local-first';

import {
    type WardEvoluHost,
    type WardEvoluStore,
    type WardEvoluWard,
    type WardStorageHistoryColumn,
    type WardStorageHistoryEntry,
    type WardStoragePersistence,
    type WardStorageRow,
    type WardStorageTable,
} from '@suite/ward-storage';
import {
    createEvoluAppOwnerFromTrezorData,
    toRelayWebSocketUrl,
} from '@suite-common/suite-sync-evolu';
import { type Result, err, ok } from '@trezor/type-utils';

import { WARD_APP_NAME, WardSchema } from './wardSchema';

const createWardQuery = createQueryBuilder(WardSchema);

type CreateOwnerWebSocketTransportDep = {
    createOwnerWebSocketTransport: typeof createOwnerWebSocketTransport;
};

type WardEvolu = Evolu<typeof WardSchema>;

type WardWrite = {
    body: string;
    done: Promise<Result<void, 'append_failed'>>;
};

type CreateWardEvoluStoreParams = {
    evolu: WardEvolu;
    appOwner: AppOwner;
    persistence: WardStoragePersistence;
} & CreateOwnerWebSocketTransportDep;

const getRowId = (table: WardStorageRow['table'], rowKey: string) =>
    table === 'wardLink'
        ? createIdFromString<'WardLinkId'>(rowKey)
        : createIdFromString<'WardAttestationId'>(rowKey);

const createWardQueries = (wardId: string) => ({
    wardLink: createWardQuery(db =>
        db.selectFrom('wardLink').selectAll().where('wardId', '=', wardId),
    ),
    wardAttestation: createWardQuery(db =>
        db.selectFrom('wardAttestation').selectAll().where('wardId', '=', wardId),
    ),
});

type WardQueries = ReturnType<typeof createWardQueries>;

// Every value ever written to a row's body and wallet, oldest first, with the query wardd's own
// Evolu store reads a ward with. Evolu keeps one value per column and lets any writer mark a row
// deleted, so a holder of the owner key could otherwise replace, delete or move a genuine record.
const wardHistoryQuery = createWardQuery(db =>
    db
        .selectFrom('evolu_history')
        .select(['table', 'id', 'column', 'value'])
        .where('table', 'in', ['wardLink', 'wardAttestation'])
        .where('column', 'in', ['body', 'wardId'])
        .orderBy('timestamp'),
);

const isWardHistoryColumn = (column: string): column is WardStorageHistoryColumn =>
    column === 'body' || column === 'wardId';

type HeldWardRow = {
    id: string;
    isDeleted: SqliteBoolean | null;
    toCounter: number | null;
    body: string | null;
};

const createWardEvoluStore = ({
    evolu,
    appOwner,
    persistence,
    createOwnerWebSocketTransport,
}: CreateWardEvoluStoreParams): WardEvoluStore => {
    let unuseOwner = () => {};
    // An instance writes a row only after its previous write of that row has settled, and an
    // identical write still in flight is joined, as wardd's own store does.
    const writes = new Map<string, WardWrite>();

    const detachRelay = () => {
        unuseOwner();
        unuseOwner = () => {};
    };

    const getHeldRows = (queries: WardQueries, table: WardStorageTable): readonly HeldWardRow[] =>
        table === 'wardLink'
            ? evolu.getQueryRows(queries.wardLink)
            : evolu.getQueryRows(queries.wardAttestation);

    // A value that is not a string can neither name a ward nor be a record, so it is left out,
    // which leaves wardd's answer as it is. Ids go as hex, as wardd keys Evolu's id bytes.
    const getHistory = (table: WardStorageTable): WardStorageHistoryEntry[] =>
        evolu
            .getQueryRows(wardHistoryQuery)
            .flatMap(entry =>
                entry.table === table &&
                isWardHistoryColumn(entry.column) &&
                typeof entry.value === 'string'
                    ? [{ id: bytesToHex(entry.id), column: entry.column, value: entry.value }]
                    : [],
            );

    const writeRow = (
        wardId: string,
        queries: WardQueries,
        { table, rowKey, toCounter, body }: WardStorageRow,
    ) => {
        const rowId = getRowId(table, rowKey);
        const key = `${table}/${rowId}`;
        const previous = writes.get(key);

        if (previous?.body === body) {
            return previous.done;
        }

        const getHeldRow = () => getHeldRows(queries, table).find(heldRow => heldRow.id === rowId);
        const isStored = () => {
            const heldRow = getHeldRow();

            return (
                heldRow !== undefined &&
                !heldRow.isDeleted &&
                heldRow.toCounter === toCounter &&
                heldRow.body === body
            );
        };

        const write = () =>
            new Promise<Result<void, 'append_failed'>>(resolve => {
                // Every upsert adds to the row's history, so an identical row is left as it is.
                if (isStored()) {
                    resolve(ok());

                    return;
                }

                // A stored change can still be invisible (Evolu quarantines one with a drifted
                // clock), and `onError` can follow a stored one, so the row is read back.
                const settle = () => resolve(isStored() ? ok() : err('append_failed'));

                try {
                    evolu.upsert(
                        table,
                        {
                            id: rowId,
                            wardId,
                            toCounter: NonNegativeInt.orThrow(toCounter),
                            body,
                            ...(getHeldRow()?.isDeleted ? { isDeleted: sqliteFalse } : {}),
                        },
                        { onSuccess: settle, onError: settle },
                    );
                } catch {
                    // Evolu throws for a mutation it never stores, such as one over its size
                    // limit, or on a disposed instance.
                    resolve(err('append_failed'));
                }
            });

        const done = (previous ? previous.done.then(write, write) : write()).finally(() => {
            if (writes.get(key)?.done === done) {
                writes.delete(key);
            }
        });

        writes.set(key, { body, done });

        return done;
    };

    const openWard: WardEvoluStore['openWard'] = async ({ wardId }) => {
        const queries = createWardQueries(wardId);
        // Subscribed, so rows another replica sends are in `getQueryRows` without a reload, and
        // a write's row is there once its `onSuccess` runs.
        const unsubscribeLinks = evolu.subscribeQuery(queries.wardLink)(() => {});
        const unsubscribeAttestations = evolu.subscribeQuery(queries.wardAttestation)(() => {});
        const unsubscribeHistory = evolu.subscribeQuery(wardHistoryQuery)(() => {});
        const close = () => {
            unsubscribeLinks();
            unsubscribeAttestations();
            unsubscribeHistory();
        };

        try {
            await Promise.all([
                evolu.loadQuery(queries.wardLink),
                evolu.loadQuery(queries.wardAttestation),
                evolu.loadQuery(wardHistoryQuery),
            ]);
        } catch {
            close();

            return err('storage_unavailable');
        }

        const ward: WardEvoluWard = {
            getHistory,
            upsert: row => writeRow(wardId, queries, row),
            close,
        };

        return ok(ward);
    };

    return {
        persistence,
        openWard,
        attachRelay: ({ relayUrl }) => {
            detachRelay();

            const url = RelayUrlFromString.fromUnknown(toRelayWebSocketUrl(relayUrl));

            // An invalid relay URL can never connect, so the owner stays local.
            if (url.ok) {
                unuseOwner = evolu.useOwner(appOwner, {
                    transports: [
                        createOwnerWebSocketTransport({ url: url.value, ownerId: appOwner.id }),
                    ],
                });
            }
        },
        detachRelay,
        dispose: async () => {
            detachRelay();
            await evolu[Symbol.asyncDispose]();
        },
    };
};

export type WardEvoluHostDeps = {
    run: Run<EvoluDeps>;
} & CreateOwnerWebSocketTransportDep;

/**
 * WARD owners' databases on Suite Sync's Evolu deps: the same shared worker and `run`, a database
 * of their own per owner. Lives in the lazily loaded Evolu chunk.
 */
export const createWardEvoluHost = (deps: WardEvoluHostDeps): WardEvoluHost => ({
    open: async ({ wardOwnerSecret }) => {
        // The WARD owner secret derives the Evolu owner as wardd derives it, from the same
        // SLIP-21 labels Suite Sync uses for its own owner.
        const appOwner = createEvoluAppOwnerFromTrezorData({ data: wardOwnerSecret });

        if (!appOwner.ok) {
            return err('storage_unavailable');
        }

        try {
            const evolu = await deps.run(
                createEvolu(WardSchema, {
                    appName: WARD_APP_NAME,
                    // The relay is attached through `useOwner`, so it can change at any time.
                    transports: [],
                    appOwner: appOwner.value,
                }),
            );

            if (!evolu.ok) {
                return err('storage_unavailable');
            }

            return ok(
                createWardEvoluStore({
                    evolu: evolu.value,
                    appOwner: appOwner.value,
                    persistence: await evolu.value.devicePersistence,
                    createOwnerWebSocketTransport: deps.createOwnerWebSocketTransport,
                }),
            );
        } catch {
            return err('storage_unavailable');
        }
    },
});
