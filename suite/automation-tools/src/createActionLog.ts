import { type Middleware, isAction } from '@reduxjs/toolkit';

/**
 * Entries the ring keeps; older ones are overwritten and counted as dropped.
 */
export const ACTION_LOG_CAPACITY = 5000;

export type ActionLogDeps = {
    /**
     * Timestamps the entries; `performance.now()` in the app.
     * It must never go back.
     */
    now: () => number;
    capacity: number;
};

export type ActionLogEntry = {
    type: string;
    /**
     * `performance.now()` milliseconds when the action reached the log.
     */
    time: number;
};

export type ActionLogFilter = {
    /**
     * Only action types that start with it.
     */
    prefix?: string;
    /**
     * Only entries recorded at or after this time.
     */
    since?: number;
};

export type ActionLogReadParams = ActionLogFilter & {
    /**
     * At most this many entries, the newest ones.
     */
    limit: number;
};

export type ActionLogSummary = {
    /**
     * Recorded since the last reset, dropped entries included.
     */
    total: number;
    /**
     * Overwritten by newer entries once the ring was full.
     */
    dropped: number;
    capacity: number;
    /**
     * When the log was created or last reset; nothing earlier is recorded.
     */
    startedAt: number;
};

export type ActionLogReadResult = ActionLogSummary & {
    /**
     * Oldest first.
     */
    entries: ActionLogEntry[];
    /**
     * Kept entries that match the filter, before the limit.
     */
    matched: number;
    /**
     * True when the limit left out older matching entries.
     */
    truncated: boolean;
};

export type ActionLogCountResult = ActionLogSummary & {
    counts: Record<string, number>;
};

export type ActionLog = {
    middleware: Middleware;
    read: (params: ActionLogReadParams) => ActionLogReadResult;
    count: (filter: ActionLogFilter) => ActionLogCountResult;
    reset: () => ActionLogSummary;
};

/**
 * A ring of the action types a store dispatched, with their times.
 * Payloads and meta can carry confidential data, so the log never records them.
 */
export const createActionLog = (deps: ActionLogDeps): ActionLog => {
    const types = new Array<string>(deps.capacity);
    const times = new Float64Array(deps.capacity);
    let total = 0;
    let startedAt = deps.now();

    const getSummary = (): ActionLogSummary => ({
        total,
        dropped: Math.max(0, total - deps.capacity),
        capacity: deps.capacity,
        startedAt,
    });

    const record = (type: string) => {
        const index = total % deps.capacity;
        types[index] = type;
        times[index] = deps.now();
        total += 1;
    };

    /**
     * Visits the kept entries that match, newest first.
     * The clock never goes back, so the scan stops at the first entry before `since`.
     */
    const forEachMatchNewestFirst = (
        { prefix = '', since = -Infinity }: ActionLogFilter,
        visit: (type: string, time: number) => void,
    ) => {
        const kept = Math.min(total, deps.capacity);

        for (let back = 1; back <= kept; back += 1) {
            const index = (total - back) % deps.capacity;
            const time = times[index];
            if (time === undefined || time < since) {
                return;
            }

            const type = types[index];
            if (type?.startsWith(prefix)) {
                visit(type, time);
            }
        }
    };

    const middleware: Middleware = () => next => action => {
        if (isAction(action)) {
            record(action.type);
        }

        return next(action);
    };

    const read = ({ limit, ...filter }: ActionLogReadParams): ActionLogReadResult => {
        const newestFirst: ActionLogEntry[] = [];
        let matched = 0;
        forEachMatchNewestFirst(filter, (type, time) => {
            matched += 1;
            if (matched <= limit) {
                newestFirst.push({ type, time });
            }
        });

        return {
            ...getSummary(),
            entries: newestFirst.reverse(),
            matched,
            truncated: matched > limit,
        };
    };

    const count = (filter: ActionLogFilter): ActionLogCountResult => {
        const counts = new Map<string, number>();
        forEachMatchNewestFirst(filter, type => {
            counts.set(type, (counts.get(type) ?? 0) + 1);
        });

        return { ...getSummary(), counts: Object.fromEntries(counts) };
    };

    const reset = (): ActionLogSummary => {
        total = 0;
        startedAt = deps.now();

        return getSummary();
    };

    return { middleware, read, count, reset };
};
