import { combineReducers } from '@reduxjs/toolkit';
import { act } from '@testing-library/react';

import {
    type SuiteLifecycleRootState,
    onSuiteInit,
    onSuiteReady,
    suiteLifecycleReducer,
} from '@suite/suite-lifecycle';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { mock } from '@trezor/dependency-injection';

import { useBluetoothInit } from './useBluetoothInit';

// The hook only needs `init`; declaring the narrow contract keeps the test independent of the
// rest of the bluetooth service.
type TestDeps = { services: { bluetooth: { init: () => Promise<void> } } };

const renderBluetoothInit = (init = mock(() => Promise.resolve())) => {
    const { services } = createTestCompositionRoot<TestDeps, SuiteLifecycleRootState>({
        reducer: combineReducers({ suiteLifecycle: suiteLifecycleReducer }),
        services: () => ({ bluetooth: { init } }),
    });

    renderHookWithStoreProvider(() => useBluetoothInit(), { services });

    return { init, store: services.store };
};

describe('useBluetoothInit', () => {
    it('starts bluetooth when the suite becomes ready', () => {
        const { init, store } = renderBluetoothInit();

        expect(init).not.toHaveBeenCalled();

        act(() => {
            store.dispatch(onSuiteReady());
        });

        expect(init).toHaveBeenCalledTimes(1);
    });

    it('starts bluetooth only once', () => {
        const { init, store } = renderBluetoothInit();

        act(() => {
            store.dispatch(onSuiteReady());
            // Leaving `ready` in between re-runs the effect, so the guard - not the unchanged
            // selector value - is what keeps the second transition from starting it again.
            store.dispatch(onSuiteInit());
            store.dispatch(onSuiteReady());
        });

        expect(init).toHaveBeenCalledTimes(1);
    });
});
