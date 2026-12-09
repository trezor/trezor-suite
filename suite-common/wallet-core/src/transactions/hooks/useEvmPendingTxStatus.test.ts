/**
 * @jest-environment jsdom
 */
import { combineReducers, createAction, createReducer } from '@reduxjs/toolkit';

import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    testMocks,
} from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type FeesRootState, feesReducer } from '../../fees/feesReducer';
import { type TransactionsState } from '../transactionsReducerTypes';
import { useEvmPendingTxStatus } from './useEvmPendingTxStatus';

type RootState = FeesRootState & { wallet: { transactions: TransactionsState } };

const ethSymbol = asNetworkSymbol('eth');
const account = mockWalletAccount({ symbol: ethSymbol });
const WETH_ADDRESS = '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2';
const WRAP_DATA = '0xd0e30db0';
const ORIGINAL_TXID = '0xoriginal';
const NONCE = 7;

type CreateTransactionParams = {
    txid: string;
    nonce?: number;
    blockHeight?: number;
    data?: string;
    recipient?: string;
};

const createTransaction = ({
    txid,
    nonce = NONCE,
    blockHeight = 0,
    data = WRAP_DATA,
    recipient = WETH_ADDRESS,
}: CreateTransactionParams): WalletAccountTransaction => {
    const transaction = testMocks.getWalletTransaction({
        txid,
        blockHeight,
        symbol: ethSymbol,
        descriptor: account.descriptor,
        ethereumSpecific: { status: blockHeight > 0 ? 1 : -1, nonce, gasLimit: 21000, data },
    });

    return {
        ...transaction,
        details: {
            ...transaction.details,
            vin: [{ n: 0, isAddress: true, addresses: [account.descriptor] }],
            vout: [{ n: 0, isAddress: true, addresses: [recipient] }],
        },
    };
};

const setTransactions = createAction<WalletAccountTransaction[]>('test/setTransactions');

const transactionsReducer = createReducer<TransactionsState>(
    { transactions: {}, phishing: {}, fetchStatusDetail: {} },
    builder =>
        builder.addCase(setTransactions, (state, { payload }) => {
            state.transactions[account.key] = payload;
        }),
);

const renderTracking = (transactions: WalletAccountTransaction[], persistedNonce?: number) => {
    const { services } = createTestCompositionRoot<void, RootState>({
        reducer: combineReducers({
            wallet: combineReducers({ fees: feesReducer, transactions: transactionsReducer }),
        }),
    });
    services.store.dispatch(setTransactions(transactions));

    return {
        ...renderHookWithStoreProvider(
            () => useEvmPendingTxStatus(account, ORIGINAL_TXID, 'wrap', persistedNonce),
            { services },
        ),
        services,
    };
};

describe('useEvmPendingTxStatus', () => {
    it('follows a speed-up by the persisted nonce when the original was never listed', () => {
        const speedUp = createTransaction({ txid: '0xspeedup' });

        expect(renderTracking([speedUp]).result.current).toEqual({
            status: 'pending',
            nonce: undefined,
            speedUpTx: undefined,
            transaction: undefined,
        });
        expect(renderTracking([speedUp], NONCE).result.current).toEqual({
            status: 'pending',
            nonce: NONCE,
            speedUpTx: speedUp,
            transaction: speedUp,
        });
    });

    it('keeps following the nonce of the listed original after it disappears', () => {
        const speedUp = createTransaction({ txid: '0xspeedup', blockHeight: 1 });
        const { result, services } = renderTracking([createTransaction({ txid: ORIGINAL_TXID })]);

        act(() => {
            services.store.dispatch(setTransactions([speedUp]));
        });

        expect(result.current).toEqual({
            status: 'confirmed',
            nonce: NONCE,
            speedUpTx: speedUp,
            transaction: speedUp,
        });
    });

    it('prefers the persisted nonce over the nonce of the listed original', () => {
        const speedUp = createTransaction({ txid: '0xspeedup' });
        const { result, services } = renderTracking(
            [createTransaction({ txid: ORIGINAL_TXID, nonce: NONCE + 1 })],
            NONCE,
        );

        act(() => {
            services.store.dispatch(
                setTransactions([createTransaction({ txid: '0xnext', nonce: NONCE + 1 }), speedUp]),
            );
        });

        expect(result.current.speedUpTx).toBe(speedUp);
    });

    it('does not report a replacement with another purpose as a speed-up', () => {
        const cancellation = createTransaction({
            txid: '0xcancel',
            blockHeight: 1,
            data: '0x',
            recipient: account.descriptor,
        });

        expect(renderTracking([cancellation], NONCE).result.current).toEqual({
            status: 'failed',
            nonce: NONCE,
            speedUpTx: undefined,
            transaction: cancellation,
        });
    });
});
