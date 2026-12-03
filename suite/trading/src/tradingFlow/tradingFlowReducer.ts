import { type PayloadAction, type Reducer, createSlice } from '@reduxjs/toolkit';

import { type Route, type RouteParams, routerLocationChange } from '@suite/router';

import { tradingFlowRoutes } from './tradingSections';

export type TradingFlowReturnRoute = {
    routeName: Route['name'];
    params?: RouteParams;
};

export type TradingFlowState = {
    returnRoute: TradingFlowReturnRoute | undefined;
};

export type TradingFlowRootState = {
    tradingFlow: TradingFlowState;
};

const initialState: TradingFlowState = {
    returnRoute: undefined,
};

const tradingFlowSlice = createSlice({
    name: 'tradingFlow',
    initialState,
    reducers: {
        setReturnRoute(
            state: TradingFlowState,
            action: PayloadAction<TradingFlowReturnRoute | undefined>,
        ) {
            state.returnRoute = action.payload;
        },
    },
    extraReducers: builder => {
        builder.addCase(routerLocationChange, (state: TradingFlowState, { payload }) => {
            const { route } = payload;
            const isFlowRoute = route !== undefined && tradingFlowRoutes.includes(route.name);

            if (!isFlowRoute && !route?.isForegroundApp) {
                state.returnRoute = undefined;
            }
        });
    },
});

export const tradingFlowActions = tradingFlowSlice.actions;
export const tradingFlowReducer: Reducer<TradingFlowState> = tradingFlowSlice.reducer;

export const selectTradingFlowReturnRoute = (state: TradingFlowRootState) =>
    state.tradingFlow.returnRoute;
