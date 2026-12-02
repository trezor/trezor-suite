import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

export type StorageErrorPayload = 'blocked' | 'blocking';

export type StorageCorruptedPayload = string | undefined;

export type SuiteLifecycle =
    | { status: 'initial' }
    | { status: 'loading' }
    | { status: 'ready' }
    | { status: 'connect-init-error'; error: string }
    // blocked if the instance cannot upgrade due to older version running,
    // blocking in case instance is running older version thus blocking other instance
    | { status: 'db-error'; error: StorageErrorPayload }
    // inconsistent IDB state detected, need to reset storage
    | { status: 'db-corrupted'; error: StorageCorruptedPayload }
    // the remembered wallets are encrypted and could not be decrypted
    | { status: 'db-locked' };

export type SuiteLifecycleState = {
    online: boolean;
    lifecycle: SuiteLifecycle;
};

export type SuiteLifecycleRootState = {
    suiteLifecycle: SuiteLifecycleState;
};

export const suiteLifecycleInitialState: SuiteLifecycleState = {
    online: true,
    lifecycle: { status: 'initial' },
};

const suiteLifecycleSlice = createSlice({
    name: 'suiteLifecycle',
    initialState: suiteLifecycleInitialState,
    reducers: {
        onSuiteInit(state: SuiteLifecycleState) {
            state.lifecycle = { status: 'loading' };
        },
        onSuiteReady(state: SuiteLifecycleState) {
            state.lifecycle = { status: 'ready' };
        },
        setConnectInitError(state: SuiteLifecycleState, { payload }: PayloadAction<string>) {
            state.lifecycle = { status: 'connect-init-error', error: payload };
        },
        setStorageError(
            state: SuiteLifecycleState,
            { payload }: PayloadAction<StorageErrorPayload>,
        ) {
            state.lifecycle = { status: 'db-error', error: payload };
        },
        setStorageCorrupted(
            state: SuiteLifecycleState,
            { payload }: PayloadAction<StorageCorruptedPayload>,
        ) {
            state.lifecycle = { status: 'db-corrupted', error: payload };
        },
        setStorageLocked(state: SuiteLifecycleState) {
            state.lifecycle = { status: 'db-locked' };
        },
        updateOnlineStatus(state: SuiteLifecycleState, { payload }: PayloadAction<boolean>) {
            state.online = payload;
        },
    },
});

export const {
    onSuiteInit,
    onSuiteReady,
    setConnectInitError,
    setStorageCorrupted,
    setStorageError,
    setStorageLocked,
    updateOnlineStatus,
} = suiteLifecycleSlice.actions;
export const suiteLifecycleReducer = suiteLifecycleSlice.reducer;

export const selectIsSuiteOnline = (state: SuiteLifecycleRootState) => state.suiteLifecycle.online;
export const selectSuiteLifecycle = (state: SuiteLifecycleRootState) =>
    state.suiteLifecycle.lifecycle;
export const selectSuiteLifecycleStatus = (state: SuiteLifecycleRootState) =>
    state.suiteLifecycle.lifecycle.status;
