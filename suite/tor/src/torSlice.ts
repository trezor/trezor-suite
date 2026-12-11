import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { TorStatus } from '@suite/tor-types';

export type TorState = {
    torStatus: TorStatus;
};

const initialState: TorState = {
    torStatus: TorStatus.Disabled,
};

const torSlice = createSlice({
    name: 'tor',
    initialState,
    reducers: {
        setTorStatus: (state: TorState, { payload }: PayloadAction<TorStatus>) => {
            state.torStatus = payload;
        },
    },
});

export type TorRootState = {
    tor: TorState;
};

export const torActions = torSlice.actions;
export const torReducer = torSlice.reducer;
