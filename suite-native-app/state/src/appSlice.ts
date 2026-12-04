import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

type AppSliceState = {
    isAppBootstrapped: boolean;
};

type AppSliceRootState = {
    app: AppSliceState;
};

export const appSliceInitialState: AppSliceState = {
    isAppBootstrapped: false,
};

export const appSlice = createSlice({
    name: 'app',
    initialState: appSliceInitialState,
    reducers: {
        setIsAppBootstrapped: (state, { payload }: PayloadAction<boolean>) => {
            state.isAppBootstrapped = payload;
        },
    },
});

export const selectIsAppBootstrapped = (state: AppSliceRootState) => state.app.isAppBootstrapped;

export const { setIsAppBootstrapped } = appSlice.actions;
export const appReducer = appSlice.reducer;
