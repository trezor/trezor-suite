import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';

import {
    LOCK_TYPE,
    type LocksRootState,
    lockDevice,
    locksInitialState,
    locksReducer,
    selectIsDeviceLocked,
} from './locksSlice';

const getStore = (overrides: Partial<typeof locksInitialState> = {}) =>
    createTestCompositionRoot<void, LocksRootState>({
        reducer: combineReducers({ locks: locksReducer }),
        preloadedState: { locks: { ...locksInitialState, ...overrides } },
    }).services.store;

const getState = (overrides: Partial<typeof locksInitialState> = {}) => ({
    locks: { ...locksInitialState, ...overrides },
});

describe('locksReducer', () => {
    it('initializes with all locks at 0', () => {
        const store = getStore();
        expect(store.getState().locks).toEqual(locksInitialState);
    });

    it('does not decrement lock counter below 0', () => {
        const store = getStore();
        store.dispatch(lockDevice(false));
        expect(store.getState().locks[LOCK_TYPE.DEVICE]).toBe(0);
    });

    it('increments and decrements the device lock counter', () => {
        const store = getStore();

        store.dispatch(lockDevice(true));
        expect(store.getState().locks[LOCK_TYPE.DEVICE]).toBe(1);

        store.dispatch(lockDevice(false));
        expect(store.getState().locks[LOCK_TYPE.DEVICE]).toBe(0);
    });
});

describe('lock selectors', () => {
    it('selectIsDeviceLocked', () => {
        expect(selectIsDeviceLocked(getState())).toBe(false);
        expect(selectIsDeviceLocked(getState({ [LOCK_TYPE.DEVICE]: 1 }))).toBe(true);
    });
});
