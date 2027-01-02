import { type Reducer } from '@reduxjs/toolkit';
import { FLUSH, type Transform, persistReducer } from 'redux-persist';
import autoMergeLevel1 from 'redux-persist/lib/stateReconciler/autoMergeLevel1';
import autoMergeLevel2 from 'redux-persist/lib/stateReconciler/autoMergeLevel2';

import { type ReducerState } from '@trezor/redux-utils';

import { createAsyncMigrate } from './createAsyncMigrate';
import { type MigrationsManifest } from './migrationTypes';
import { type MMKVStorage } from './mmkvStorage';

export const preparePersistReducer = <TReducer extends Reducer<any, any>>({
    reducer,
    persistedKeys,
    key,
    version,
    migrations,
    transforms,
    mergeLevel = 1,
    storage,
    throttle,
}: {
    reducer: TReducer;
    persistedKeys: ReadonlyArray<keyof ReducerState<TReducer>>;
    key: string;
    version: number;
    migrations?: MigrationsManifest;
    transforms?: Array<Transform<any, any>>;
    mergeLevel?: 1 | 2;
    storage: MMKVStorage;
    throttle?: number;
}): TReducer => {
    const persistConfig = {
        key,
        storage,
        whitelist: persistedKeys as string[],
        version,
        migrate: createAsyncMigrate<ReducerState<TReducer>>(migrations ?? {}),
        transforms,
        stateReconciler: (mergeLevel === 2 ? autoMergeLevel2 : autoMergeLevel1) as any,
        timeout: 0, // Disable default 5s timeout to prevent occasional data loss.
        throttle,
    };

    const persistedReducer = persistReducer(persistConfig, reducer);

    // FLUSH only writes pending changes, but redux-persist returns a new state object for it. That
    // re-renders subscribers and makes a parent persistor re-serialize this reducer's state.
    const flushStableReducer: typeof persistedReducer = (state, action) => {
        const nextState = persistedReducer(state, action);

        return action.type === FLUSH && state !== undefined ? state : nextState;
    };

    return flushStableReducer as TReducer;
};
