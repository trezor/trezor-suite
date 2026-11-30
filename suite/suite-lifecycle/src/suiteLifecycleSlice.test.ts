import {
    onSuiteInit,
    onSuiteReady,
    selectIsSuiteOnline,
    selectSuiteLifecycle,
    setConnectInitError,
    setStorageCorrupted,
    setStorageError,
    suiteLifecycleInitialState,
    suiteLifecycleReducer,
    updateOnlineStatus,
} from './suiteLifecycleSlice';

describe('suiteLifecycleReducer', () => {
    it('is online and initial initially', () => {
        const state = { suiteLifecycle: suiteLifecycleReducer(undefined, { type: 'unknown' }) };

        expect(selectIsSuiteOnline(state)).toBe(true);
        expect(selectSuiteLifecycle(state)).toEqual({ status: 'initial' });
    });

    it('updates online status', () => {
        const offline = suiteLifecycleReducer(
            suiteLifecycleInitialState,
            updateOnlineStatus(false),
        );
        const online = suiteLifecycleReducer(offline, updateOnlineStatus(true));

        expect(selectIsSuiteOnline({ suiteLifecycle: offline })).toBe(false);
        expect(selectIsSuiteOnline({ suiteLifecycle: online })).toBe(true);
    });

    it.each([
        [onSuiteInit(), { status: 'loading' }],
        [onSuiteReady(), { status: 'ready' }],
        [setConnectInitError('Error'), { status: 'connect-init-error', error: 'Error' }],
        [setStorageError('blocked'), { status: 'db-error', error: 'blocked' }],
        [setStorageCorrupted('Corrupted'), { status: 'db-corrupted', error: 'Corrupted' }],
    ])('sets lifecycle on %o', (action, lifecycle) => {
        const state = suiteLifecycleReducer(suiteLifecycleInitialState, action);

        expect(selectSuiteLifecycle({ suiteLifecycle: state })).toEqual(lifecycle);
    });
});
