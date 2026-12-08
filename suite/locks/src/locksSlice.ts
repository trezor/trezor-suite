import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

export const LOCK_TYPE = {
    ROUTER: 'router', // restricted route changes, all other actions are possible
    DEVICE: 'device', // restricted device call (TrezorConnect)
} as const;

export type LockType = (typeof LOCK_TYPE)[keyof typeof LOCK_TYPE];

export type LocksState = Record<LockType, number>;

export type LocksRootState = { locks: LocksState };

export const locksInitialState: LocksState = {
    [LOCK_TYPE.ROUTER]: 0,
    [LOCK_TYPE.DEVICE]: 0,
};

const changeLock = (state: LocksState, lock: LockType, enabled: boolean) => {
    state[lock] = Math.max(state[lock] + (enabled ? 1 : -1), 0);
};

export const locksSlice = createSlice({
    name: 'locks',
    initialState: locksInitialState,
    reducers: {
        lockDevice: (state, { payload }: PayloadAction<boolean>) => {
            changeLock(state, LOCK_TYPE.DEVICE, payload);
        },
        lockRouter: (state, { payload }: PayloadAction<boolean>) => {
            changeLock(state, LOCK_TYPE.ROUTER, payload);
        },
    },
});

export const { lockDevice, lockRouter } = locksSlice.actions;

export type LockAction = ReturnType<typeof lockDevice> | ReturnType<typeof lockRouter>;

export const locksReducer = locksSlice.reducer;

export const selectIsDeviceLocked = (state: LocksRootState) => !!state.locks[LOCK_TYPE.DEVICE];
export const selectIsRouterLocked = (state: LocksRootState) => !!state.locks[LOCK_TYPE.ROUTER];
