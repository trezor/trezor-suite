import { testMocks } from '@suite-common/test-utils';
import { type AccountKey } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type AccountInfo } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import * as fixtures from './__fixtures__/transactionsReducer';
import { transactionsActions } from './transactionsActions';
import { prepareTransactionsReducer, transactionsInitialState } from './transactionsReducer';
import type { TransactionsRootState, TransactionsState } from './transactionsReducerTypes';
import { selectAreAllAccountTransactionsLoaded } from './transactionsSelectors';
import { fetchTransactionsPageThunk } from './transactionsThunks';
import { type AccountsRootState } from '../accounts/accountsReducer';

const transactionsReducer = prepareTransactionsReducer(undefined);

const account = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

describe(transactionsReducer.name, () => {
    describe('restoreTransactions', () => {
        const createStoredRow = (txid: string, order: number, owner = account) => {
            const { descriptor, deviceState, symbol } = owner;

            return {
                tx: testMocks.getWalletTransaction({ descriptor, deviceState, symbol, txid }),
                order,
            };
        };

        it('gives each account its transactions in their stored order', () => {
            const otherAccount = mockWalletAccount({
                symbol: account.symbol,
                descriptor: asAccountDescriptor('other'),
            });

            const result = transactionsReducer(
                transactionsInitialState,
                transactionsActions.restoreTransactions({
                    txs: [
                        createStoredRow('a', 1),
                        createStoredRow('b', 0, otherAccount),
                        createStoredRow('c', 0),
                    ],
                    phishing: [{ key: account.key, value: ['a'] }],
                }),
            );

            const getTxids = (key: AccountKey) => result.transactions[key]?.map(tx => tx.txid);
            expect(Object.keys(result.transactions)).toHaveLength(2);
            expect(getTxids(account.key)).toEqual(['c', 'a']);
            expect(getTxids(otherAccount.key)).toEqual(['b']);
            expect(result.phishing).toEqual({ [account.key]: ['a'] });
        });
    });

    describe('addTransaction', () => {
        it('returns the same state when no tx changes', () => {
            const state: TransactionsState = {
                ...transactionsInitialState,
                transactions: { [account.key]: [testMocks.getWalletTransaction()] },
            };

            const result = transactionsReducer(state, {
                type: transactionsActions.addTransaction.type,
                payload: { account, transactions: [testMocks.getWalletTransaction()] },
            });

            expect(result).toBe(state);
        });

        it('deep-freezes added txs', () => {
            const result = transactionsReducer(transactionsInitialState, {
                type: transactionsActions.addTransaction.type,
                payload: { account, transactions: [testMocks.getWalletTransaction()] },
            });

            expect(Object.isFrozen(result.transactions[account.key]?.[0]?.details.vin[0])).toBe(
                true,
            );
        });

        it('deep-freezes updated txs', () => {
            const state: TransactionsState = {
                ...transactionsInitialState,
                transactions: {
                    [account.key]: [testMocks.getWalletTransaction({ blockHeight: 0 })],
                },
            };

            const result = transactionsReducer(state, {
                type: transactionsActions.addTransaction.type,
                payload: { account, transactions: [testMocks.getWalletTransaction()] },
            });

            expect(Object.isFrozen(result.transactions[account.key]?.[0]?.details.vin[0])).toBe(
                true,
            );
        });

        it('keeps unchanged txs by reference', () => {
            const a = testMocks.getWalletTransaction({ txid: 'a' });
            const c = testMocks.getWalletTransaction({ txid: 'c' });
            const state: TransactionsState = {
                ...transactionsInitialState,
                transactions: {
                    [account.key]: [
                        a,
                        testMocks.getWalletTransaction({ txid: 'b', blockHeight: 0 }),
                        c,
                    ],
                },
            };

            const result = transactionsReducer(state, {
                type: transactionsActions.addTransaction.type,
                payload: {
                    account,
                    transactions: [
                        testMocks.getWalletTransaction({ txid: 'new' }),
                        testMocks.getWalletTransaction({ txid: 'b' }),
                    ],
                },
            });

            expect(result.transactions[account.key]?.[1]).toBe(a);
            expect(result.transactions[account.key]?.[3]).toBe(c);
        });

        fixtures.addTransaction.forEach(f => {
            it(f.description, () => {
                const result = transactionsReducer(
                    {
                        ...transactionsInitialState,
                        ...f.initialState,
                    },
                    {
                        type: transactionsActions.addTransaction.type,
                        payload: f.actionPayload,
                    },
                );

                expect(result.transactions).toStrictEqual(f.result);
            });
        });
    });

    describe('removeTransaction', () => {
        fixtures.removeTransaction.forEach(f => {
            it(f.description, () => {
                const result = transactionsReducer(
                    {
                        ...transactionsInitialState,
                        ...f.initialState,
                    },
                    {
                        type: transactionsActions.removeTransaction.type,
                        payload: f.actionPayload,
                    },
                );

                expect(result.transactions).toStrictEqual(f.result);
            });
        });
    });

    describe('removeTransaction of a walked history', () => {
        const loaded = (): TransactionsState => ({
            ...transactionsInitialState,
            transactions: {
                [account.key]: [
                    testMocks.getWalletTransaction({ txid: 'confirmed', blockHeight: 100 }),
                    testMocks.getWalletTransaction({ txid: 'pending', blockHeight: 0 }),
                ],
            },
            fetchStatusDetail: {
                [account.key]: {
                    status: 'idle',
                    error: null,
                    areAllTransactionsLoaded: true,
                    fetchedPages: { count: 1, perPage: 25 },
                },
            },
        });

        it('forgets that the history was walked to its end once a confirmed one is gone', () => {
            const state = transactionsReducer(
                loaded(),
                transactionsActions.removeTransaction({ account, txs: [{ txid: 'confirmed' }] }),
            );

            expect(state.fetchStatusDetail[account.key]).toEqual({ status: 'idle', error: null });
        });

        it('keeps the walk when only a pending one is gone', () => {
            const state = transactionsReducer(
                loaded(),
                transactionsActions.removeTransaction({ account, txs: [{ txid: 'pending' }] }),
            );

            expect(state.fetchStatusDetail[account.key]?.areAllTransactionsLoaded).toBe(true);
        });
    });

    describe('fetchTransactionsPageThunk.fulfilled', () => {
        const fetchedPage = (
            state: TransactionsState,
            page: number,
            hasPageAfter = true,
            from?: number,
        ) =>
            transactionsReducer(
                state,
                fetchTransactionsPageThunk.fulfilled(
                    {
                        history: { transactions: [testMocks.getWalletTransaction()] },
                        page: { index: page, size: 25, total: hasPageAfter ? page + 1 : page },
                    } as unknown as AccountInfo,
                    'requestId',
                    { accountKey: account.key, page, perPage: 25, from },
                ),
            );

        it('counts only the pages fetched in order', () => {
            const state = fetchedPage(fetchedPage(transactionsInitialState, 1), 3);

            expect(state.fetchStatusDetail[account.key]?.fetchedPages).toEqual({
                count: 1,
                perPage: 25,
            });
        });

        it('marks the history loaded at the last page fetched in order', () => {
            const state = fetchedPage(fetchedPage(transactionsInitialState, 1), 2, false);

            expect(state.fetchStatusDetail[account.key]?.areAllTransactionsLoaded).toBe(true);
        });

        it('does not mark the history loaded at a last page fetched out of order', () => {
            const state = fetchedPage(transactionsInitialState, 3, false);

            expect(state.fetchStatusDetail[account.key]?.areAllTransactionsLoaded).toBeUndefined();
        });

        it('reopens a loaded history once a wider window puts a page after its last one', () => {
            const state = fetchedPage(
                fetchedPage(transactionsInitialState, 1, false),
                1,
                true,
                100,
            );

            expect(state.fetchStatusDetail[account.key]?.areAllTransactionsLoaded).toBeUndefined();
        });

        it('keeps a loaded history closed when a wider window finds nothing older', () => {
            const state = fetchedPage(
                fetchedPage(transactionsInitialState, 1, false),
                1,
                false,
                100,
            );

            expect(state.fetchStatusDetail[account.key]?.areAllTransactionsLoaded).toBe(true);
        });

        it('keeps a loaded history closed when a page is refetched without a wider window', () => {
            const state = fetchedPage(fetchedPage(transactionsInitialState, 1, false), 1);

            expect(state.fetchStatusDetail[account.key]?.areAllTransactionsLoaded).toBe(true);
        });
    });

    describe('fetchTransactionsPageThunk.fulfilled after an account sync', () => {
        const PER_PAGE = 25;
        const getTransactions = (from: number, count: number) =>
            Array.from({ length: count }, (_, index) =>
                testMocks.getWalletTransaction({
                    txid: `tx-${from + index}`,
                    blockHeight: 1000 - from - index,
                }),
            );

        // An account sync stores page 1 without a page number and without a fetch status.
        const synced = () =>
            transactionsReducer(
                transactionsInitialState,
                transactionsActions.addTransaction({
                    account,
                    transactions: getTransactions(0, 25),
                }),
            );

        const fetchedPage = (
            state: TransactionsState,
            page: number,
            payload: Partial<AccountInfo>,
        ) => {
            const transactions = payload.history?.transactions ?? [];
            const withPage = transactionsReducer(
                state,
                transactionsActions.addTransaction({
                    account,
                    transactions,
                    page,
                    perPage: PER_PAGE,
                }),
            );

            return transactionsReducer(
                withPage,
                fetchTransactionsPageThunk.fulfilled(payload as AccountInfo, 'requestId', {
                    accountKey: account.key,
                    page,
                    perPage: PER_PAGE,
                }),
            );
        };

        const getAreAllLoaded = (state: TransactionsState) =>
            selectAreAllAccountTransactionsLoaded(
                {
                    wallet: {
                        transactions: state,
                        accounts: [{ ...account, history: { ...account.history, total: -1 } }],
                    },
                } as TransactionsRootState & AccountsRootState,
                account.key,
            );

        it('ends a cursor-paged history at the empty page after the synced one', () => {
            const withPage2 = fetchedPage(synced(), 2, {
                history: { total: -1, unconfirmed: 0, transactions: getTransactions(25, 10) },
                stellarCursor: 'cursor-2',
            });
            const state = fetchedPage(withPage2, 3, {
                history: { total: -1, unconfirmed: 0, transactions: [] },
                stellarCursor: 'cursor-2',
            });

            expect(getAreAllLoaded(withPage2)).toBe(false);
            expect(getAreAllLoaded(state)).toBe(true);
        });

        it('ends a marker-paged history at the synced page after it without a marker', () => {
            const state = fetchedPage(synced(), 2, {
                history: { total: -1, unconfirmed: 0, transactions: getTransactions(25, 10) },
            });

            expect(getAreAllLoaded(state)).toBe(true);
        });

        it('keeps a marker-paged history open while the page after the synced one has a marker', () => {
            const state = fetchedPage(synced(), 2, {
                history: { total: -1, unconfirmed: 0, transactions: getTransactions(25, 25) },
                marker: { ledger: 1, seq: 1 },
            });

            expect(state.fetchStatusDetail[account.key]?.fetchedPages).toEqual({
                count: 2,
                perPage: PER_PAGE,
            });
            expect(getAreAllLoaded(state)).toBe(false);
        });
    });
});
