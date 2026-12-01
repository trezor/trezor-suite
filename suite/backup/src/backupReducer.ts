import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import type { ConfirmKey } from './types';

export const actionPrefix = '@suite/backup';

export interface BackupState {
    userConfirmed: ConfirmKey[];
}

const initialState: BackupState = {
    userConfirmed: [],
};

export const backupSlice = createSlice({
    name: 'backup',
    initialState,
    reducers: {
        toggleCheckboxByKey: (state, { payload }: PayloadAction<ConfirmKey>) => {
            if (!state.userConfirmed.includes(payload)) {
                state.userConfirmed.push(payload);

                return;
            }
            state.userConfirmed.splice(
                state.userConfirmed.findIndex(r => r === payload),
                1,
            );
        },
        resetReducer: () => initialState,
    },
});

export const backupActions = backupSlice.actions;
export const backupReducer = backupSlice.reducer;
