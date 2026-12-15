import { type Middleware, isAction } from '@reduxjs/toolkit';

/**
 * Entries the ring keeps; older ones are overwritten and counted as dropped.
 */
export const ACTION_LOG_CAPACITY = 5000;

export type ActionLogDeps = {
    /**
     * Timestamps the entries; `performance.now()` in the app.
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
    /**
     * Records the type of every plain action that passes; never its payload or meta.
     */
    middleware: Middleware;
    read: (params: ActionLogReadParams) => ActionLogReadResult;
    count: (filter: ActionLogFilter) => ActionLogCountResult;
    reset: () => ActionLogSummary;
};

/**
 * A ring of the action types a store dispatched, with their times.
 * Payloads and meta can carry confidential data, so the log never sees them.
 */
export const createActionLog = (deps: ActionLogDeps): ActionLog => {
    const types = new Array<string>(deps.capacity);
    const times = new Float64Array(deps.capacity);
    let total = 0;
    let startedAt = deps.now();

    const getDropped = () => Math.max(0, total - deps.capacity);

    const getSummary = (): ActionLogSummary => ({
        total,
        dropped: getDropped(),
        capacity: deps.capacity,
        startedAt,
    });

    const record = (type: string) => {
        const index = total % deps.capacity;
        types[index] = type;
        times[index] = deps.now();
        total += 1;
    };

    const getMatchingEntries = (filter: ActionLogFilter): ActionLogEntry[] => {
        const prefix = filter.prefix ?? '';
        const since = filter.since ?? -Infinity;
        const kept = Math.min(total, deps.capacity);
        const dropped = getDropped();
        const entries: ActionLogEntry[] = [];

        for (let offset = 0; offset < kept; offset += 1) {
            const index = (dropped + offset) % deps.capacity;
            const type = types[index];
            const time = times[index];
            if (type?.startsWith(prefix) && time !== undefined && time >= since) {
                entries.push({ type, time });
            }
        }

        return entries;
    };

    const middleware: Middleware = () => next => action => {
        if (isAction(action)) {
            record(action.type);
        }

        return next(action);
    };

    const read = ({ limit, ...filter }: ActionLogReadParams): ActionLogReadResult => {
        const matching = getMatchingEntries(filter);

        return {
            ...getSummary(),
            entries: matching.slice(Math.max(0, matching.length - limit)),
            matched: matching.length,
            truncated: matching.length > limit,
        };
    };

    const count = (filter: ActionLogFilter): ActionLogCountResult => {
        const counts = new Map<string, number>();
        getMatchingEntries(filter).forEach(({ type }) => {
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
