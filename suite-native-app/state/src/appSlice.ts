import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

type AppSliceState = {
    isAppShellReady: boolean;
};

type AppSliceRootState = {
    app: AppSliceState;
};

export const appSliceInitialState: AppSliceState = {
    isAppShellReady: false,
};

export const appSlice = createSlice({
    name: 'app',
    initialState: appSliceInitialState,
    reducers: {
        setIsAppShellReady: (state, { payload }: PayloadAction<boolean>) => {
            state.isAppShellReady = payload;
        },
    },
});

export const selectIsAppShellReady = (state: AppSliceRootState) => state.app.isAppShellReady;

export const { setIsAppShellReady } = appSlice.actions;
export const appReducer = appSlice.reducer;
