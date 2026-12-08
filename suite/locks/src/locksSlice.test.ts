import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';

import {
    LOCK_TYPE,
    type LocksRootState,
    lockDevice,
    lockRouter,
    locksInitialState,
    locksReducer,
    selectIsDeviceLocked,
    selectIsRouterLocked,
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

    it('increments and decrements router lock counter', () => {
        const store = getStore();

        store.dispatch(lockRouter(true));
        expect(store.getState().locks[LOCK_TYPE.ROUTER]).toBe(1);

        store.dispatch(lockRouter(true));
        expect(store.getState().locks[LOCK_TYPE.ROUTER]).toBe(2);

        store.dispatch(lockRouter(false));
        expect(store.getState().locks[LOCK_TYPE.ROUTER]).toBe(1);

        store.dispatch(lockRouter(false));
        expect(store.getState().locks[LOCK_TYPE.ROUTER]).toBe(0);
    });

    it('does not decrement lock counter below 0', () => {
        const store = getStore();
        store.dispatch(lockDevice(false));
        expect(store.getState().locks[LOCK_TYPE.DEVICE]).toBe(0);
    });

    it('handles device lock independently', () => {
        const store = getStore();

        store.dispatch(lockDevice(true));
        expect(store.getState().locks[LOCK_TYPE.DEVICE]).toBe(1);
        expect(store.getState().locks[LOCK_TYPE.ROUTER]).toBe(0);

        store.dispatch(lockDevice(false));
        expect(store.getState().locks[LOCK_TYPE.DEVICE]).toBe(0);
    });
});

describe('lock selectors', () => {
    it('selectIsDeviceLocked', () => {
        expect(selectIsDeviceLocked(getState())).toBe(false);
        expect(selectIsDeviceLocked(getState({ [LOCK_TYPE.DEVICE]: 1 }))).toBe(true);
        expect(selectIsDeviceLocked(getState({ [LOCK_TYPE.ROUTER]: 1 }))).toBe(false);
    });

    it('selectIsRouterLocked', () => {
        expect(selectIsRouterLocked(getState())).toBe(false);
        expect(selectIsRouterLocked(getState({ [LOCK_TYPE.ROUTER]: 1 }))).toBe(true);
        expect(selectIsRouterLocked(getState({ [LOCK_TYPE.DEVICE]: 1 }))).toBe(false);
    });
});
