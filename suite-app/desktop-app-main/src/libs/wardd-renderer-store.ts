/**
 * Each wallet's store for the wardd Suite desktop runs in a utility process. The rows stay in the
 * renderer: every operation is a request to the main process, which relays it there. Runs in the
 * utility process.
 */
import { createHash, randomUUID } from 'crypto';

import type {
    WardStorageErrorCode,
    WardStorageHistoryEntry,
    WardStorageOp,
    WardStoragePersistence,
    WardStorageResult,
} from '@suite/desktop-app-api';
import { type Result, err, ok } from '@trezor/type-utils';
import { isArrayMember, typedObjectKeys } from '@trezor/utils';
import { type OpenWardBackend, type WardRowStore, createRowWardBackend } from '@trezor/wardd';

import { requestMain } from './thread';

// Main gives the renderer 30, 10, 25 and 2 s. This process waits a little longer, so main always
// answers first, and only a main that is gone leaves it to this bound.
const MAIN_ANSWER_TIMEOUT_MS: Record<WardStorageOp['op'], number> = {
    open: 32_000,
    rows: 12_000,
    upsert: 30_000,
    close: 3_000,
};

const CLOSE_TIMEOUT_MS = 3_000;

// Keyed by every code, so a code added to the contract has to be added here too.
const WARD_STORAGE_ERROR_CODES = typedObjectKeys({
    bad_request: true,
    renderer_unavailable: true,
    timeout: true,
    unknown_owner: true,
    unknown_store: true,
    storage_unavailable: true,
    not_persisted: true,
    append_failed: true,
} satisfies Record<WardStorageErrorCode, true>);

const WARD_STORAGE_PERSISTENCES = typedObjectKeys({
    Unknown: true,
    NotPersisted: true,
    Persisted: true,
} satisfies Record<WardStoragePersistence, true>);

const BAD_ANSWER: WardStorageResult = { ok: false, error: 'bad_request' };

/** Sends one operation of a store to the renderer. Never rejects: a failure is a code. */
export type RequestWardStorage = (op: WardStorageOp) => Promise<WardStorageResult>;

export type OpenRendererWardStoreDeps = {
    requestWardStorage: RequestWardStorage;
    /** wardd's verbose log, when it keeps one. */
    log?: (line: string) => void;
};

/** wardd's `OpenWardBackend`, for stores the renderer keeps. */
export type OpenRendererWardStore = OpenWardBackend;

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;

const isWardStorageHistoryEntry = (value: unknown): value is WardStorageHistoryEntry =>
    isRecord(value) &&
    typeof value.id === 'string' &&
    (value.column === 'body' || value.column === 'wardId') &&
    typeof value.value === 'string';

const isWardStorageHistory = (value: unknown): value is WardStorageHistoryEntry[] =>
    Array.isArray(value) && value.every(isWardStorageHistoryEntry);

// Main checked the renderer's answer already, but this one still comes over a process boundary.
const toWardStorageResult = (answer: unknown): WardStorageResult => {
    if (!isRecord(answer)) {
        return BAD_ANSWER;
    }

    if (answer.ok === false) {
        return typeof answer.error === 'string' &&
            isArrayMember(answer.error, WARD_STORAGE_ERROR_CODES)
            ? { ok: false, error: answer.error }
            : BAD_ANSWER;
    }

    if (answer.ok !== true) {
        return BAD_ANSWER;
    }

    const { persistence, history } = answer;

    if (history !== undefined && !isWardStorageHistory(history)) {
        return BAD_ANSWER;
    }

    return {
        ok: true,
        persistence:
            typeof persistence === 'string' && isArrayMember(persistence, WARD_STORAGE_PERSISTENCES)
                ? persistence
                : undefined,
        history,
    };
};

export const requestWardStorageFromMain: RequestWardStorage = async op => {
    try {
        const answer = await requestMain({
            method: 'wardStorage',
            params: op,
            timeoutMs: MAIN_ANSWER_TIMEOUT_MS[op.op],
        });

        return toWardStorageResult(answer);
    } catch {
        // Main answers every store request itself, so a rejection means no answer came in time.
        return { ok: false, error: 'timeout' };
    }
};

/** The key wardd keys a wallet's store by, and the renderer finds the WARD owner by. */
export const getWardOwnerKey = (wardOwnerSecret: string) =>
    createHash('sha256').update(wardOwnerSecret.toLowerCase()).digest('hex');

type RendererWard = {
    ownerKey: string;
    /** Lower-case hex. */
    wardId: string;
};

type GetWardStorageOp = (storeId: string) => WardStorageOp;

type SentWardStorageOp = {
    sentStoreId: string;
    result: WardStorageResult;
};

// The message is the code alone: wardd sends it on to Connect.
const toError = (code: WardStorageErrorCode) => new Error(code);

const openRendererWardRowStore = async (
    deps: OpenRendererWardStoreDeps,
    ward: RendererWard,
): Promise<WardRowStore> => {
    const closeStoreId = (storeIdToClose: string) =>
        deps.requestWardStorage({ op: 'close', storeId: storeIdToClose });

    const openStoreId = async (): Promise<Result<string, WardStorageErrorCode>> => {
        const newStoreId = randomUUID();
        const opened = await deps.requestWardStorage({
            op: 'open',
            storeId: newStoreId,
            ownerKey: ward.ownerKey,
            wardId: ward.wardId,
        });

        if (!opened.ok) {
            // An open that timed out can still finish in the renderer: closing its id frees it.
            if (opened.error === 'timeout') {
                await closeStoreId(newStoreId);
            }

            return err(opened.error);
        }

        deps.log?.(`store opened (persistence ${opened.persistence ?? 'not reported'})`);

        return ok(newStoreId);
    };

    const opened = await openStoreId();

    if (!opened.success) {
        throw toError(opened.error);
    }

    let storeId = opened.payload;
    let needsReopen = false;
    let reopening: Promise<Result<void, WardStorageErrorCode>> | undefined;

    // The old store is closed first: when it was the owner's last one, the renderer opens the
    // owner afresh, which is what a failed write asks for.
    const reopen = () => {
        reopening ??= (async (): Promise<Result<void, WardStorageErrorCode>> => {
            await closeStoreId(storeId);

            const reopened = await openStoreId();

            if (!reopened.success) {
                return reopened;
            }

            storeId = reopened.payload;
            needsReopen = false;

            return ok();
        })().finally(() => {
            reopening = undefined;
        });

        return reopening;
    };

    const ensureOpen = async () => {
        if (!needsReopen && reopening === undefined) {
            return;
        }

        const reopened = await reopen();

        if (!reopened.success) {
            throw toError(reopened.error);
        }
    };

    // Unless an operation that ran meanwhile has already opened another one.
    const markStale = (staleStoreId: string) => {
        if (storeId === staleStoreId) {
            needsReopen = true;
        }
    };

    const send = async (getOp: GetWardStorageOp): Promise<SentWardStorageOp> => {
        await ensureOpen();

        const sentStoreId = storeId;
        const result = await deps.requestWardStorage(getOp(sentStoreId));

        return { sentStoreId, result };
    };

    // A store the renderer does not know was dropped with its page, or with its owner: it is
    // opened again once, and the operation tried once more.
    const request = async (getOp: GetWardStorageOp): Promise<SentWardStorageOp> => {
        const sent = await send(getOp);

        if (sent.result.ok || sent.result.error !== 'unknown_store') {
            return sent;
        }

        markStale(sent.sentStoreId);

        const retried = await send(getOp);

        if (!retried.result.ok && retried.result.error === 'unknown_store') {
            markStale(retried.sentStoreId);
        }

        return retried;
    };

    return {
        history: async table => {
            const { result } = await request(currentStoreId => ({
                op: 'rows',
                storeId: currentStoreId,
                table,
            }));

            if (!result.ok) {
                throw toError(result.error);
            }

            if (result.history === undefined) {
                throw toError('bad_request');
            }

            return result.history;
        },
        upsert: async row => {
            const { sentStoreId, result } = await request(currentStoreId => ({
                op: 'upsert',
                storeId: currentStoreId,
                ...row,
            }));

            if (result.ok) {
                return;
            }

            if (result.error === 'not_persisted') {
                deps.log?.('append refused: not_persisted');
            }

            // The renderer may still hold the write, or an instance that failed it: the next
            // operation starts on a store opened afresh.
            if (result.error === 'append_failed' || result.error === 'timeout') {
                markStale(sentStoreId);
            }

            throw toError(result.error);
        },
        // Never rejects: `Wardd.close` closes every store at once, and one rejection would keep
        // it from forgetting them all.
        close: async () => {
            const closing = (async () => {
                await reopening;
                await closeStoreId(storeId);
            })();
            let timer: ReturnType<typeof setTimeout> | undefined;

            await Promise.race([
                closing.catch(() => {}),
                new Promise<void>(resolve => {
                    timer = setTimeout(resolve, CLOSE_TIMEOUT_MS);
                }),
            ]);
            clearTimeout(timer);
        },
    };
};

/**
 * Opens each wallet's store in the renderer. The renderer finds its owner by the owner key, so
 * the WARD owner secret never leaves this process, and it is not kept here either.
 */
export const createOpenRendererWardStore =
    (deps: OpenRendererWardStoreDeps): OpenRendererWardStore =>
    async ({ wardId, wardOwnerSecret }) => {
        const store = await openRendererWardRowStore(deps, {
            ownerKey: getWardOwnerKey(wardOwnerSecret),
            wardId: Buffer.from(wardId).toString('hex'),
        });

        return createRowWardBackend(store, wardId);
    };
