import { configureStore } from '@reduxjs/toolkit';

import { createMockDeps } from '@trezor/dependency-injection';

import { type ActionLogDeps, createActionLog } from './createActionLog';

type TestStoreParams = {
    capacity: number;
    startTime?: number;
};

const createTestStore = ({ capacity, startTime = 0 }: TestStoreParams) => {
    let time = startTime;
    const actionLog = createActionLog(createMockDeps<ActionLogDeps>({ now: () => time, capacity }));
    const store = configureStore({
        reducer: (state: number = 0) => state + 1,
        middleware: getDefaultMiddleware => getDefaultMiddleware().concat(actionLog.middleware),
    });

    const setTime = (nextTime: number) => {
        time = nextTime;
    };

    const dispatchAt = (actions: [type: string, time: number][]) => {
        actions.forEach(([type, dispatchTime]) => {
            setTime(dispatchTime);
            store.dispatch({ type });
        });
    };

    return { actionLog, store, setTime, dispatchAt };
};

describe(createActionLog.name, () => {
    it('records only the type and the time of each action, never its payload or meta', () => {
        const { actionLog, store, setTime } = createTestStore({ capacity: 10, startTime: 5 });

        setTime(12.5);
        store.dispatch({
            type: '@test/account-updated',
            payload: { address: 'bc1q-not-recorded', balance: '1' },
            meta: { label: 'not recorded' },
        });

        expect(actionLog.read({ limit: 10 })).toEqual({
            entries: [{ type: '@test/account-updated', time: 12.5 }],
            matched: 1,
            truncated: false,
            total: 1,
            dropped: 0,
            capacity: 10,
            startedAt: 5,
        });
    });

    it('overwrites the oldest entries once full and counts them as dropped', () => {
        const { actionLog, dispatchAt } = createTestStore({ capacity: 3 });

        dispatchAt([
            ['@test/a', 1],
            ['@test/b', 2],
            ['@test/c', 3],
            ['@test/d', 4],
            ['@test/e', 5],
        ]);

        expect(actionLog.read({ limit: 10 })).toMatchObject({
            entries: [
                { type: '@test/c', time: 3 },
                { type: '@test/d', time: 4 },
                { type: '@test/e', time: 5 },
            ],
            total: 5,
            dropped: 2,
            capacity: 3,
        });
    });

    it('filters by prefix and time and keeps the newest entries within the limit', () => {
        const { actionLog, dispatchAt } = createTestStore({ capacity: 10 });

        dispatchAt([
            ['@wallet/sync', 10],
            ['@suite/ready', 20],
            ['@wallet/sync', 30],
            ['@wallet/update', 40],
        ]);

        expect(actionLog.read({ prefix: '@wallet/', limit: 10 })).toMatchObject({
            entries: [
                { type: '@wallet/sync', time: 10 },
                { type: '@wallet/sync', time: 30 },
                { type: '@wallet/update', time: 40 },
            ],
            matched: 3,
            truncated: false,
        });
        expect(actionLog.read({ since: 30, limit: 10 })).toMatchObject({
            entries: [
                { type: '@wallet/sync', time: 30 },
                { type: '@wallet/update', time: 40 },
            ],
        });
        expect(actionLog.read({ prefix: '@wallet/', limit: 2 })).toMatchObject({
            entries: [
                { type: '@wallet/sync', time: 30 },
                { type: '@wallet/update', time: 40 },
            ],
            matched: 3,
            truncated: true,
        });
        expect(actionLog.read({ limit: 0 })).toMatchObject({
            entries: [],
            matched: 4,
            truncated: true,
        });
    });

    it('counts the matching entries by type', () => {
        const { actionLog, dispatchAt } = createTestStore({ capacity: 4 });

        dispatchAt([
            ['@wallet/sync', 10],
            ['@suite/ready', 20],
            ['@wallet/sync', 30],
            ['@wallet/update', 40],
            ['@wallet/sync', 50],
        ]);

        expect(actionLog.count({})).toEqual({
            counts: { '@suite/ready': 1, '@wallet/sync': 2, '@wallet/update': 1 },
            total: 5,
            dropped: 1,
            capacity: 4,
            startedAt: 0,
        });
        expect(actionLog.count({ prefix: '@wallet/sync', since: 40 })).toMatchObject({
            counts: { '@wallet/sync': 1 },
        });
    });

    it('empties the log on reset and records again from the reset time', () => {
        const { actionLog, dispatchAt, setTime } = createTestStore({ capacity: 2 });

        dispatchAt([
            ['@test/a', 1],
            ['@test/b', 2],
            ['@test/c', 3],
        ]);
        setTime(100);

        expect(actionLog.reset()).toEqual({ total: 0, dropped: 0, capacity: 2, startedAt: 100 });
        expect(actionLog.read({ limit: 10 })).toMatchObject({ entries: [], matched: 0 });

        dispatchAt([['@test/d', 101]]);

        expect(actionLog.read({ limit: 10 })).toMatchObject({
            entries: [{ type: '@test/d', time: 101 }],
            total: 1,
            dropped: 0,
            startedAt: 100,
        });
    });
});
