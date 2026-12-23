import { combineReducers } from '@reduxjs/toolkit';

import { type BuyFormRootState, buyFormReducer } from './buy/buyFormSlice';
import { type SellFormRootState, sellFormReducer } from './sell/sellFormSlice';

export type TradingFormsState = BuyFormRootState['tradingForms'] &
    SellFormRootState['tradingForms'];

export const tradingFormsReducer = combineReducers({
    buy: buyFormReducer,
    sell: sellFormReducer,
});
