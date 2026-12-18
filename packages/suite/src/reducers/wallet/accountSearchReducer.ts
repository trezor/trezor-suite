import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { deviceActions } from '@suite-common/device';
import { changeNetworks } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type AccountSearchRootState = { wallet: { accountSearch: AccountSearchState } };

export const ACCOUNT_SEARCH_PREFIX = '@suite/account-search';

export type AccountSearchState = {
    coinFilter: Array<NetworkSymbol>;
    searchString: string | undefined;
};

export const accountSearchInitialState: AccountSearchState = {
    coinFilter: [],
    searchString: undefined,
};

const accountSearchSlice = createSlice({
    name: ACCOUNT_SEARCH_PREFIX,
    initialState: accountSearchInitialState,
    reducers: {
        setCoinFilter(state: AccountSearchState, action: PayloadAction<Array<NetworkSymbol>>) {
            state.coinFilter = action.payload ?? [];
        },
        toggleCoinFilter(state: AccountSearchState, action: PayloadAction<NetworkSymbol>) {
            const symbol = action.payload;
            if (!symbol) return;

            if (state.coinFilter.includes(symbol)) {
                state.coinFilter = state.coinFilter.filter(s => s !== symbol);
            } else {
                state.coinFilter.push(symbol);
            }
        },
        setSearchString(state: AccountSearchState, action: PayloadAction<string | undefined>) {
            state.searchString = action.payload;
        },
    },
    extraReducers: builder => {
        // reset coin filter on:
        // 1) disabling/enabling coins
        // 2) adding a new account is handled directly in add account modal, reacting on ACCOUNT.CREATE would cause resetting during initial accounts discovery
        builder.addCase(changeNetworks, state => {
            state.coinFilter = [];
            state.searchString = undefined;
        });
        // reset coin filter search
        builder.addCase(deviceActions.selectDevice, state => {
            state.searchString = undefined;
        });
    },
});

export const accountSearchActions = accountSearchSlice.actions;
export const accountSearchReducer = accountSearchSlice.reducer;

export const selectAccountSearch = (state: AccountSearchRootState) => state.wallet.accountSearch;

export default accountSearchReducer;
