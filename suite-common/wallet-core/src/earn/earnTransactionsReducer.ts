import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { type events } from '@suite-common/analytics';
import { type AccountKey } from '@suite-common/wallet-types';

import { accountsActions } from '../accounts/accountsActions';
import { transactionsActions } from '../transactions/transactionsActions';

export type EarnTransactionFlow = events.TransactionBroadcastStatusFlow;

export type TrackedEarnTransaction = {
    accountKey: AccountKey;
    txid: string;
    flow: EarnTransactionFlow;
    isCancellation: boolean;
    originalTxid?: string;
    isRbf: boolean;
};

export type EarnTransactionsState = Record<string, TrackedEarnTransaction>;

export type EarnTransactionsRootState = {
    wallet: {
        earnTransactions: EarnTransactionsState;
    };
};

export const EARN_TRANSACTION_TOAST_TYPE = {
    stake: 'tx-staked',
    freeze: 'tx-staked',
    unstake: 'tx-unstaked',
    claim: 'tx-claimed',
    withdraw: 'tx-withdrawn',
    vote: 'tx-voted',
    'yield-deposit': 'tx-yield-deposit',
    'yield-withdraw': 'tx-yield-withdraw',
    'yield-redeem': 'tx-yield-withdraw',
    'merkl-claim': 'tx-yield-claim',
    approve: null,
    revoke: null,
    wrap: null,
    unwrap: null,
} as const satisfies Record<EarnTransactionFlow, string | null>;

export type EarnTransactionToastType = NonNullable<
    (typeof EARN_TRANSACTION_TOAST_TYPE)[EarnTransactionFlow]
>;

export const earnTransactionsInitialState: EarnTransactionsState = {};

type EarnTransactionRef = Pick<TrackedEarnTransaction, 'accountKey' | 'txid'>;

export const getEarnTransactionKey = ({ accountKey, txid }: EarnTransactionRef) =>
    `${accountKey}:${txid}`;

const earnTransactionsSlice = createSlice({
    name: 'earnTransactions',
    initialState: earnTransactionsInitialState,
    reducers: {
        settleEarnTransaction: (
            state: EarnTransactionsState,
            { payload }: PayloadAction<EarnTransactionRef[]>,
        ) => {
            payload.forEach(transaction => {
                delete state[getEarnTransactionKey(transaction)];
            });
        },
    },
    extraReducers: builder => {
        builder.addCase(
            transactionsActions.transactionBroadcastStatus,
            (state: EarnTransactionsState, { payload }) => {
                if (payload.status === 'success') {
                    const accountKey = payload.account.key;
                    const { prevTxid } = payload;
                    const previous = prevTxid
                        ? state[getEarnTransactionKey({ accountKey, txid: prevTxid })]
                        : undefined;
                    const tracked = {
                        accountKey,
                        txid: payload.txid,
                        flow: payload.flow,
                        originalTxid: previous?.originalTxid ?? prevTxid,
                        isCancellation: payload.isCancellation ?? false,
                        isRbf: payload.isRbf ?? false,
                    };
                    state[getEarnTransactionKey(tracked)] = tracked;
                }
            },
        );
        builder.addCase(accountsActions.removeAccount, (state, action) => {
            const removedAccountKeys = new Set(action.payload.map(account => account.key));

            Object.entries(state).forEach(([key, tracked]) => {
                if (removedAccountKeys.has(tracked.accountKey)) {
                    delete state[key];
                }
            });
        });
    },
});

export const earnTransactionsActions = earnTransactionsSlice.actions;
export const earnTransactionsReducer = earnTransactionsSlice.reducer;

export const selectTrackedEarnTransaction = (
    state: EarnTransactionsRootState,
    accountKey: AccountKey,
    txid: string,
): TrackedEarnTransaction | undefined =>
    state.wallet.earnTransactions[getEarnTransactionKey({ accountKey, txid })];

// A fee bump or cancellation can still lose to any earlier transaction with the same nonce.
export const selectCompetingEarnTransactions = (
    state: EarnTransactionsRootState,
    winner: TrackedEarnTransaction,
): TrackedEarnTransaction[] => {
    const originalTxid = winner.originalTxid ?? winner.txid;

    return Object.values(state.wallet.earnTransactions).filter(
        tx => tx.accountKey === winner.accountKey && (tx.originalTxid ?? tx.txid) === originalTxid,
    );
};
