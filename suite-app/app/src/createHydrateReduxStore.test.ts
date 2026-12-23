import { setStorageError } from '@suite/suite-lifecycle';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { type PreloadStoreAction } from '@trezor/suite';
import { createDeferred } from '@trezor/utils';

import { type HydrateReduxStoreDeps, createHydrateReduxStore } from './createHydrateReduxStore';
import { type AppState } from './store';

describe(createHydrateReduxStore.name, () => {
    it('waits for preloading and the state patch before replacing the reducer', async () => {
        const preloading = createDeferred<PreloadStoreAction>();
        const statePatch = createDeferred<undefined>();
        const preloadAction: PreloadStoreAction = setStorageError('blocked');
        const deps = createMockDeps<HydrateReduxStoreDeps>({
            preloadStore: () => preloading.promise,
            getStatePatch: () => statePatch.promise,
            reducer: mock(),
            store: { replaceReducer: () => undefined },
        });

        const hydration = createHydrateReduxStore(deps)();

        expect(deps.preloadStore).toHaveBeenCalledTimes(1);
        expect(deps.getStatePatch).not.toHaveBeenCalled();
        expect(deps.store.replaceReducer).not.toHaveBeenCalled();

        preloading.resolve(preloadAction);
        await preloading.promise;

        expect(deps.getStatePatch).toHaveBeenCalledTimes(1);
        expect(deps.store.replaceReducer).not.toHaveBeenCalled();

        statePatch.resolve(undefined);
        expect(await hydration).toBe(preloadAction);

        expect(deps.reducer).toHaveBeenCalledWith(undefined, preloadAction);
        expect(deps.store.replaceReducer).toHaveBeenCalledTimes(1);
        expect(deps.store.replaceReducer).toHaveBeenCalledWith(expect.any(Function));
    });

    it('starts from the hydrated state once, then from the current one', async () => {
        const hydratedState = { hydrated: true } as unknown as AppState;
        const currentState = { hydrated: false } as unknown as AppState;
        const deps = createMockDeps<HydrateReduxStoreDeps>({
            preloadStore: () => Promise.resolve(setStorageError('blocked')),
            getStatePatch: () => Promise.resolve(undefined),
            reducer: state => (state as AppState | undefined) ?? hydratedState,
            store: { replaceReducer: () => undefined },
        });
        await createHydrateReduxStore(deps)();
        const reducer = deps.store.replaceReducer.mock.calls[0]?.[0];
        const action = { type: 'any' };

        expect(reducer?.(currentState, action)).toBe(hydratedState);
        expect(reducer?.(currentState, action)).toBe(currentState);
    });

    it('still obtains the state patch when IndexedDB is unsupported, without replacing the reducer', async () => {
        const deps = createMockDeps<HydrateReduxStoreDeps>({
            preloadStore: () => Promise.resolve(undefined),
            getStatePatch: () => Promise.resolve(undefined),
            reducer: null,
            store: { replaceReducer: null },
        });

        expect(await createHydrateReduxStore(deps)()).toBeUndefined();

        expect(deps.getStatePatch).toHaveBeenCalledTimes(1);
    });
});
