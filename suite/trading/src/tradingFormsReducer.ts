import { combineReducers } from '@reduxjs/toolkit';

import { type BuyFormRootState, buyFormReducer } from './views/buy/state/buyFormSlice';

export type TradingFormsState = BuyFormRootState['tradingForms'];

export const tradingFormsReducer = combineReducers({
    buy: buyFormReducer,
});
