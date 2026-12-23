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
        // Account creation also runs during discovery, so only reset on explicit wallet or network changes.
        builder.addCase(changeNetworks, () => accountSearchInitialState);
        builder.addCase(deviceActions.selectDevice, () => accountSearchInitialState);
    },
});

export const accountSearchActions = accountSearchSlice.actions;
export const accountSearchReducer = accountSearchSlice.reducer;

export const selectAccountSearch = (state: AccountSearchRootState) => state.wallet.accountSearch;

export default accountSearchReducer;
