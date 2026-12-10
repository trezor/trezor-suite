import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

export const LOCK_TYPE = {
    DEVICE: 'device', // restricted device call (TrezorConnect)
} as const;

export type LockType = (typeof LOCK_TYPE)[keyof typeof LOCK_TYPE];

export type LocksState = Record<LockType, number>;

export type LocksRootState = { locks: LocksState };

export const locksInitialState: LocksState = {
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
    },
});

export const { lockDevice } = locksSlice.actions;

export const locksReducer = locksSlice.reducer;

export const selectIsDeviceLocked = (state: LocksRootState) => !!state.locks[LOCK_TYPE.DEVICE];
