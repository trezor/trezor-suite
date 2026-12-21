import { type Middleware, configureStore } from '@reduxjs/toolkit';

import { setBitcoinAmountUnits } from '@suite-common/wallet-core';
import { PROTO } from '@trezor/connect';

import { prepareBuyFormListenerMiddleware } from './buyFormListener';
import { buyFormActions } from './buyFormSlice';
import { tradingFormsReducer } from '../tradingFormsReducer';

jest.mock('./buyFormSelectors', () => ({
    selectBuyFormIsAmountInSats: (state: { areSatsSelected: boolean }) => state.areSatsSelected,
    selectBuyFormNetworkSymbol: () => 'btc',
}));

const createStore = () => {
    const listener: Middleware = prepareBuyFormListenerMiddleware();

    return configureStore({
        reducer: {
            tradingForms: tradingFormsReducer,
            areSatsSelected: (selected = false, action) =>
                setBitcoinAmountUnits.match(action)
                    ? action.payload === PROTO.AmountUnit.SATOSHI
                    : selected,
        },
        middleware: getDefaultMiddleware => getDefaultMiddleware().prepend(listener),
    });
};

it('converts the typed amount only when the bitcoin unit changes', () => {
    const store = createStore();
    store.dispatch(buyFormActions.amountChanged({ amount: '0.0015', amountInput: 'crypto' }));
    store.dispatch(setBitcoinAmountUnits(PROTO.AmountUnit.BITCOIN));
    expect(store.getState().tradingForms.buy.amount).toBe('0.0015');
    store.dispatch(setBitcoinAmountUnits(PROTO.AmountUnit.SATOSHI));
    expect(store.getState().tradingForms.buy.amount).toBe('150000');
});
