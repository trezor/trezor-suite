import { type Draft, createSlice, isDraft, original } from '@reduxjs/toolkit';

import { accountsActions } from '@suite-common/wallet-core';
import type { AccountKey } from '@suite-common/wallet-types';
import { deepEqual } from '@trezor/utils';

import {
    type StakingAccountTransactions,
    stakingPositionsActions,
} from './stakingPositionsReducer';

export type StakingTransactionsState = Partial<Record<AccountKey, StakingAccountTransactions>>;

export const stakingTransactionsInitialState: StakingTransactionsState = {};

const getPreviousTransactions = (
    draft: StakingAccountTransactions | undefined,
): StakingAccountTransactions | undefined =>
    draft !== undefined && isDraft(draft)
        ? original(draft as Draft<StakingAccountTransactions>)
        : draft;

// The staking transactions of an account as each product reads them, kept apart from the
// positions so the history outlives a position the account closed.
const stakingTransactionsSlice = createSlice({
    name: '@suite-common/earn-staking/staking/transactions',
    initialState: stakingTransactionsInitialState,
    reducers: {},
    extraReducers: builder => {
        builder.addCase(
            stakingPositionsActions.positionsSynced,
            (state: StakingTransactionsState, { payload }) => {
                const { accountKey, transactions } = payload;

                if (Object.keys(transactions).length === 0) {
                    delete state[accountKey];

                    return;
                }

                const previousTransactions = getPreviousTransactions(state[accountKey]);

                if (deepEqual(previousTransactions, transactions)) {
                    return;
                }

                state[accountKey] = transactions;
            },
        );
        builder.addCase(
            accountsActions.removeAccount,
            (state: StakingTransactionsState, { payload }) => {
                payload.forEach(account => {
                    delete state[account.key];
                });
            },
        );
    },
});

export const stakingTransactionsReducer = stakingTransactionsSlice.reducer;
