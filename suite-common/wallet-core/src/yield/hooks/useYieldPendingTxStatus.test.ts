/**
 * @jest-environment jsdom
 */
import { useSelector } from 'react-redux';

import { combineReducers, createAction, createReducer } from '@reduxjs/toolkit';

import {
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    testMocks,
} from '@suite-common/test-utils';
import { type WalletAccountTransaction } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type FeesRootState, feesReducer } from '../../fees/feesReducer';
import { type TransactionsState } from '../../transactions/transactionsReducerTypes';
import { type YieldRootState, yieldActions, yieldReducer } from '../yieldReducer';
import { selectYieldSession } from '../yieldSelectors';
import { useYieldPendingTxStatus } from './useYieldPendingTxStatus';

type RootState = FeesRootState & YieldRootState & { wallet: { transactions: TransactionsState } };

const ethSymbol = asNetworkSymbol('eth');
const account = mockWalletAccount({ symbol: ethSymbol });
const WETH_ADDRESS = '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2';
const FLOW_KEY = 'account-key:yield-id:0xtoken';
const ORIGINAL_TXID = '0xoriginal';
const NONCE = 7;

const flow = { flowType: 'deposit', flowKey: FLOW_KEY } as const;

const createWrapTransaction = (
    transaction: Pick<WalletAccountTransaction, 'txid' | 'blockHeight' | 'fee'>,
): WalletAccountTransaction => {
    const { details } = testMocks.getWalletTransaction();

    return testMocks.getWalletTransaction({
        ...transaction,
        symbol: ethSymbol,
        descriptor: account.descriptor,
        ethereumSpecific: { status: -1, nonce: NONCE, gasLimit: 21000, data: '0xd0e30db0' },
        details: {
            ...details,
            vin: [{ n: 0, isAddress: true, addresses: [account.descriptor] }],
            vout: [{ n: 0, isAddress: true, addresses: [WETH_ADDRESS] }],
        },
    });
};

const setTransactions = createAction<WalletAccountTransaction[]>('test/setTransactions');

const transactionsReducer = createReducer<TransactionsState>(
    { transactions: {}, phishing: {}, fetchStatusDetail: {} },
    builder =>
        builder.addCase(setTransactions, (state, { payload }) => {
            state.transactions[account.key] = payload;
        }),
);

const renderTracking = (transactions: WalletAccountTransaction[], storedNonce?: number) => {
    const { services } = createTestCompositionRoot<void, RootState>({
        reducer: combineReducers({
            wallet: combineReducers({
                fees: feesReducer,
                transactions: transactionsReducer,
                stablecoinYield: yieldReducer,
            }),
        }),
    });
    const { store } = services;
    store.dispatch(setTransactions(transactions));
    store.dispatch(yieldActions.initSession({ ...flow, isWrappedNativeVault: true }));
    store.dispatch(
        yieldActions.setPendingTx({
            ...flow,
            tx: { type: 'wrap', txid: ORIGINAL_TXID, amount: '1', fee: '100', nonce: storedNonce },
        }),
    );

    const { result } = renderHookWithStoreProvider(
        () => {
            const { pendingTransaction } = useSelector((state: RootState) =>
                selectYieldSession(state, flow.flowType, flow.flowKey),
            ).action;

            return useYieldPendingTxStatus({ account, ...flow, pendingTransaction });
        },
        { services },
    );

    return {
        result,
        getPendingTransaction: () =>
            selectYieldSession(store.getState(), flow.flowType, flow.flowKey).action
                .pendingTransaction,
    };
};

describe('useYieldPendingTxStatus', () => {
    it('stores the nonce of the listed pending transaction', () => {
        const { result, getPendingTransaction } = renderTracking([
            createWrapTransaction({ txid: ORIGINAL_TXID, blockHeight: 0, fee: '100' }),
        ]);

        expect(result.current).toBe('pending');
        expect(getPendingTransaction()).toMatchObject({ txid: ORIGINAL_TXID, nonce: NONCE });
    });

    it('follows a pending speed-up with its txid and fee', () => {
        const { result, getPendingTransaction } = renderTracking(
            [createWrapTransaction({ txid: '0xspeedup', blockHeight: 0, fee: '250' })],
            NONCE,
        );

        expect(result.current).toBe('pending');
        expect(getPendingTransaction()).toMatchObject({
            txid: '0xspeedup',
            fee: '250',
            nonce: NONCE,
        });
    });

    it('leaves the stored transaction untouched once the speed-up is mined', () => {
        const { result, getPendingTransaction } = renderTracking(
            [createWrapTransaction({ txid: '0xspeedup', blockHeight: 1, fee: '250' })],
            NONCE,
        );

        expect(result.current).toBe('confirmed');
        expect(getPendingTransaction()).toMatchObject({ txid: ORIGINAL_TXID, fee: '100' });
    });
});
