import { type Store } from '@reduxjs/toolkit';

import { isCodesignBuild } from '@trezor/env-utils';
import { type PreloadStoreAction, type PreloadStoreDep } from '@trezor/suite';
import { mergeDeepObject } from '@trezor/utils';

import { type AppState, type SuiteRootReducer } from './store';

export type HydrateReduxStoreDeps = PreloadStoreDep & {
    store: Pick<Store<AppState>, 'replaceReducer'>;
    reducer: SuiteRootReducer;
    getStatePatch: () => Promise<Record<string, unknown> | undefined>;
};

export type HydrateReduxStore = () => Promise<PreloadStoreAction>;

export type HydrateReduxStoreDep = { hydrateReduxStore: HydrateReduxStore };

const patchConfirm = (statePatch: unknown) =>
    !isCodesignBuild() ||
    confirm(
        `Trezor Suite is starting with partially predefined state. Press OK only if you intended to do that!\n\n` +
            JSON.stringify(statePatch, null, 4),
    );

export const createHydrateReduxStore =
    (deps: HydrateReduxStoreDeps): HydrateReduxStore =>
    async () => {
        const preloadStoreAction = await deps.preloadStore();
        // Desktop's handshake stops the startup hang timer, so it must follow the storage read.
        const statePatch = await deps.getStatePatch();

        if (!preloadStoreAction) {
            return;
        }

        // Preserve the original preload semantics: reducers receive undefined, not the
        // current state, and the desktop patch is applied before any app effects run.
        const preloadedState = deps.reducer(undefined, preloadStoreAction);
        const partialStatePatch: Partial<AppState> | undefined = statePatch;
        const patchedState =
            partialStatePatch && patchConfirm(partialStatePatch)
                ? mergeDeepObject.withOptions(
                      { dotNotation: true },
                      preloadedState,
                      partialStatePatch,
                  )
                : preloadedState;

        let hydratedState: Partial<AppState> | undefined = patchedState;

        // Redux's replaceReducer initializes through its internal dispatch, bypassing middleware.
        // Previously preloading happened before store creation, so it must not trigger application
        // effects now either. Only the replacement's first reduction installs the hydrated state.
        deps.store.replaceReducer((state, action) => {
            // Preserve normal initialization, including filling missing slices and
            // discarding unknown state-patch keys.
            const baseState = hydratedState ?? state;
            // This reducer lives as long as the app and would keep the startup state in memory.
            hydratedState = undefined;

            return deps.reducer(baseState, action);
        });

        return preloadStoreAction;
    };
