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
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type FeesRootState, feesReducer } from '../../fees/feesReducer';
import { type TransactionsState } from '../../transactions/transactionsReducerTypes';
import { type YieldRootState, yieldActions, yieldReducer } from '../yieldReducer';
import { selectYieldSession } from '../yieldSelectors';
import { type YieldPendingTransactionState } from '../yieldTypes';
import { useYieldPendingTxStatus } from './useYieldPendingTxStatus';

type RootState = FeesRootState & YieldRootState & { wallet: { transactions: TransactionsState } };

const ethSymbol = asNetworkSymbol('eth');
const account = mockWalletAccount({ symbol: ethSymbol });
const WETH_ADDRESS = '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2';
const FLOW_KEY = 'account-key:yield-id:0xtoken';
const ORIGINAL_TXID = '0xoriginal';
const TXID = '0xconfirmed';
const NONCE = 7;
const VAULT_ADDRESS = '0x2222222222222222222222222222222222222222';
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

const receiptToken = { address: VAULT_ADDRESS, decimals: 18 };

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

const mintedShares = (amount: string): WalletAccountTransaction['tokens'][number] => ({
    type: 'recv',
    standard: 'ERC20',
    amount,
    from: ZERO_ADDRESS,
    to: account.descriptor,
    contract: VAULT_ADDRESS,
    decimals: receiptToken.decimals,
});

const createConfirmedTransaction = (
    tokens: WalletAccountTransaction['tokens'],
): WalletAccountTransaction =>
    testMocks.getWalletTransaction({
        txid: TXID,
        blockHeight: 1,
        symbol: ethSymbol,
        descriptor: account.descriptor,
        tokens,
    });

const setTransactions = createAction<WalletAccountTransaction[]>('test/setTransactions');

const transactionsReducer = createReducer<TransactionsState>(
    { transactions: {}, phishing: {}, fetchStatusDetail: {} },
    builder =>
        builder.addCase(setTransactions, (state, { payload }) => {
            state.transactions[account.key] = payload;
        }),
);

type RenderTrackingOptions = {
    pendingTransaction: YieldPendingTransactionState;
    receiptToken?: typeof receiptToken;
};

const renderTracking = (
    transactions: WalletAccountTransaction[],
    { pendingTransaction, receiptToken: trackedReceiptToken }: RenderTrackingOptions,
) => {
    const flow = {
        flowType: pendingTransaction.type === 'redeem' ? 'withdraw' : 'deposit',
        flowKey: FLOW_KEY,
    } as const;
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
    store.dispatch(yieldActions.setPendingTx({ ...flow, tx: pendingTransaction }));

    const { result } = renderHookWithStoreProvider(
        () => {
            const { pendingTransaction: storedPendingTransaction } = useSelector(
                (state: RootState) => selectYieldSession(state, flow.flowType, flow.flowKey),
            ).action;

            return useYieldPendingTxStatus({
                account,
                ...flow,
                pendingTransaction: storedPendingTransaction,
                receiptToken: trackedReceiptToken,
                assetToken: { address: WETH_ADDRESS, decimals: 18 },
            });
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

const renderWrapTracking = (transactions: WalletAccountTransaction[], storedNonce?: number) =>
    renderTracking(transactions, {
        pendingTransaction: {
            type: 'wrap',
            txid: ORIGINAL_TXID,
            amount: '1',
            fee: '100',
            nonce: storedNonce,
        },
    });

const renderDepositTracking = (
    transactions: WalletAccountTransaction[],
    options: Pick<RenderTrackingOptions, 'receiptToken'> = {},
) =>
    renderTracking(transactions, {
        pendingTransaction: { type: 'deposit', txid: TXID, amount: '100', fee: '100' },
        ...options,
    });

describe('useYieldPendingTxStatus', () => {
    it('stores the nonce of the listed pending transaction', () => {
        const { result, getPendingTransaction } = renderWrapTracking([
            createWrapTransaction({ txid: ORIGINAL_TXID, blockHeight: 0, fee: '100' }),
        ]);

        expect(result.current.status).toBe('pending');
        expect(getPendingTransaction()).toMatchObject({ txid: ORIGINAL_TXID, nonce: NONCE });
    });

    it('follows a pending speed-up with its txid and fee', () => {
        const { result, getPendingTransaction } = renderWrapTracking(
            [createWrapTransaction({ txid: '0xspeedup', blockHeight: 0, fee: '250' })],
            NONCE,
        );

        expect(result.current.status).toBe('pending');
        expect(getPendingTransaction()).toMatchObject({
            txid: '0xspeedup',
            fee: '250',
            nonce: NONCE,
        });
    });

    it('leaves the stored transaction untouched once the speed-up is mined', () => {
        const { result, getPendingTransaction } = renderWrapTracking(
            [createWrapTransaction({ txid: '0xspeedup', blockHeight: 1, fee: '250' })],
            NONCE,
        );

        expect(result.current.status).toBe('confirmed');
        expect(getPendingTransaction()).toMatchObject({ txid: ORIGINAL_TXID, fee: '100' });
    });

    describe('confirmed receipt amount', () => {
        it('reads only the redeemed assets transferred to this account in the confirmed transaction', () => {
            const assets = {
                ...mintedShares('2000000000000019'),
                contract: WETH_ADDRESS,
                from: VAULT_ADDRESS,
            };
            const { result } = renderTracking(
                [
                    createConfirmedTransaction([
                        mintedShares('100'),
                        { ...assets, to: VAULT_ADDRESS },
                        assets,
                    ]),
                ],
                {
                    pendingTransaction: { type: 'redeem', txid: TXID, amount: '1' },
                    receiptToken,
                },
            );

            expect(result.current).toEqual({
                status: 'confirmed',
                confirmedReceiptAmount: '0.002000000000000019',
            });
        });

        it('reads the shares the confirmed deposit minted', () => {
            const { result } = renderDepositTracking(
                [createConfirmedTransaction([mintedShares('98250000000000000000')])],
                { receiptToken },
            );

            expect(result.current).toEqual({
                status: 'confirmed',
                confirmedReceiptAmount: '98.25',
            });
        });

        it('is null while the deposit is pending', () => {
            const { result } = renderDepositTracking(
                [
                    {
                        ...createConfirmedTransaction([mintedShares('98250000000000000000')]),
                        blockHeight: 0,
                    },
                ],
                { receiptToken },
            );

            expect(result.current).toEqual({ status: 'pending', confirmedReceiptAmount: null });
        });

        it('is null when the confirmed deposit lists no minted shares', () => {
            const { result } = renderDepositTracking([createConfirmedTransaction([])], {
                receiptToken,
            });

            expect(result.current).toEqual({ status: 'confirmed', confirmedReceiptAmount: null });
        });

        it('is null without the receipt token', () => {
            const { result } = renderDepositTracking([
                createConfirmedTransaction([mintedShares('98250000000000000000')]),
            ]);

            expect(result.current).toEqual({ status: 'confirmed', confirmedReceiptAmount: null });
        });
    });
});
