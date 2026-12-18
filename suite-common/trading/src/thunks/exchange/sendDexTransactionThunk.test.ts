import { combineReducers } from '@reduxjs/toolkit';
import { type CryptoId } from 'invity-api';

import { mockAddressValidator } from '@suite-common/address/mocks';
import { deviceInitialState } from '@suite-common/device';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    blockchainInitialState,
    feesInitialState,
    initialWalletSettingsState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { confirmExchangeTradeThunk } from './confirmExchangeTradeThunk';
import {
    type SendDexTransactionThunkDeps,
    type SendDexTransactionThunkState,
} from './sendDexTransactionThunk';
import { mockTradingQueryClient } from '../../../mocks';
import { MIN_MAX_QUOTES_OK } from '../../__fixtures__/exchangeUtils';
import { accountBtc, accountEth } from '../../__fixtures__/utils';
import { type TradingExchangeState } from '../../reducers/exchangeReducer';
import { initialState } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import { type TradingError } from '../../types';
import { tradingThunks } from '../common';

import { exchangeThunks } from './index';

jest.mock('./confirmExchangeTradeThunk', () => {
    const actual = jest.requireActual('./confirmExchangeTradeThunk');

    return {
        ...actual,
        confirmExchangeTradeThunk: Object.assign(
            jest.fn(actual.confirmExchangeTradeThunk),
            actual.confirmExchangeTradeThunk,
        ),
    };
});

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

describe('sendDexTransactionThunk', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    const getQuote = () => {
        const quoteNotTyped = MIN_MAX_QUOTES_OK[0];
        if (!quoteNotTyped) throw new Error('Missing test fixture');
        const quote = {
            ...quoteNotTyped,
            send: quoteNotTyped.send as CryptoId,
            receive: quoteNotTyped.receive as CryptoId,
            receiveAddress: 'receiveAddress',
            orderId: 'orderId',
            isDex: true,
            dexTx: {
                from: 'from',
                to: 'to',
                data: 'data',
                value: 'value',
            },
            status: 'APPROVAL_REQ',
            partnerPaymentExtraId: 'partnerPaymentExtraId',
        };

        return quote;
    };

    const getMocks = (initialExchangeState?: Partial<TradingExchangeState>) => {
        const { store } = createTestCompositionRoot<
            SendDexTransactionThunkDeps,
            SendDexTransactionThunkState
        >({
            services: () => ({
                networks: {
                    addressValidator: mockAddressValidator(),
                },
                queryClient: mockTradingQueryClient(),
            }),
            reducer: combineReducers({
                wallet: combineReducers({
                    accounts: (): Account[] => [],
                    blockchain: () => blockchainInitialState,
                    fees: () => feesInitialState,
                    settings: () => initialWalletSettingsState,
                    transactions: () => transactionsInitialState,
                    trading: tradingReducer,
                }),
                device: () => deviceInitialState,
            }),
            preloadedState: {
                wallet: {
                    trading: {
                        ...initialState,
                        exchange: {
                            ...initialState.exchange,
                            selectedQuote: getQuote(),
                            ...initialExchangeState,
                        },
                    },
                },
            },
        }).services;

        const account = accountEth as Account;

        return {
            store,
            returnUrl: 'returnUrl',
            account,
        };
    };

    describe('should return error', () => {
        it.each([
            ['when selectedQuote is undefined', { selectedQuote: undefined }],
            ['when selectedQuote has neither dexTx nor sendAddress', { selectedQuote: {} }],
            ['when selectedQuote has not receiveAddress', { selectedQuote: { dexTx: {} } }],
            [
                'when selectedQuote status is not APPROVAL_REQ or CONFIRM',
                { selectedQuote: { dexTx: {}, receiveAddress: '', status: 'SUCCESS' } },
            ],
        ])('%s', async (_, selectedQuote) => {
            const { store, returnUrl, account } = getMocks({
                selectedQuote: selectedQuote as TradingExchangeState['selectedQuote'],
            });

            const result = await store.dispatch(
                exchangeThunks.sendDexTransactionThunk({
                    account,
                    returnUrl,
                    decimals: 18,
                    shouldSendInSats: false,
                    nextStep: jest.fn(),
                    triggerAnalyticsTradeConfirmation: jest.fn(),
                    processResponseData: jest.fn(),
                    signAndPushSendFormTransaction: jest.fn(),
                }),
            );

            expect(result.meta.requestStatus).toEqual('rejected');
            expect(result.payload).toEqual({
                type: 'error',
                code: 'cannot-send-transaction',
            });
        });
    });

    describe('should return error after recompose and sign transaction', () => {
        it.each<[string, unknown, TradingError]>([
            [
                'when payload is undefined',
                undefined,
                {
                    type: 'sign-tx-error',
                    code: 'cannot-send-transaction',
                    cause: { source: 'unexpected', message: 'Rejected' },
                },
            ],
            [
                'when payload is a trading error',
                { type: 'error', code: 'payment-requests-failed' },
                { type: 'error', code: 'payment-requests-failed' },
            ],
            [
                'when payload is not a trading error',
                { success: false },
                {
                    type: 'sign-tx-error',
                    code: 'cannot-send-transaction',
                    cause: { source: 'unexpected', message: undefined },
                },
            ],
            [
                'when signing times out',
                { type: 'sign-transaction-timeout', code: 'cannot-send-transaction' },
                { type: 'sign-transaction-timeout', code: 'cannot-send-transaction' },
            ],
            [
                'when the signing was cancelled on the device',
                { type: 'sign-cancelled', code: 'cannot-send-transaction' },
                { type: 'sign-cancelled', code: 'cannot-send-transaction' },
            ],
        ])('%s', async (_, recomposeAndSignPayload, expectedPayload) => {
            const { store, returnUrl, account } = getMocks();

            (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock) = jest
                .fn()
                .mockImplementation(
                    createThunk('@trading/thunk/recomposeAndSignTx', (_, { rejectWithValue }) =>
                        rejectWithValue(recomposeAndSignPayload),
                    ),
                );

            const result = await store.dispatch(
                exchangeThunks.sendDexTransactionThunk({
                    account,
                    returnUrl,
                    decimals: 18,
                    shouldSendInSats: false,
                    nextStep: jest.fn(),
                    triggerAnalyticsTradeConfirmation: jest.fn(),
                    processResponseData: jest.fn(),
                    signAndPushSendFormTransaction: jest.fn(),
                }),
            );

            expect(result.meta.requestStatus).toEqual('rejected');
            expect(result.payload).toEqual(expectedPayload);
        });
    });

    it('should successfully call confirmTradeThunk for approval transaction', async () => {
        const { store, returnUrl, account } = getMocks();

        (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock) = jest
            .fn()
            .mockImplementation(
                createThunk('@trading/thunk/recomposeAndSignTx', (_, { fulfillWithValue }) =>
                    fulfillWithValue({ success: true, payload: { txid: 'txid' } }),
                ),
            );

        const confirmExchangeTradeThunkSpy = (
            confirmExchangeTradeThunk as unknown as jest.Mock
        ).mockImplementation(createThunk('@trading-exchange/thunk/confirmTrade', () => undefined));

        const nextStep = jest.fn();
        const result = await store.dispatch(
            exchangeThunks.sendDexTransactionThunk({
                account,
                returnUrl,
                decimals: 18,
                shouldSendInSats: false,
                nextStep,
                triggerAnalyticsTradeConfirmation: jest.fn(),
                processResponseData: jest.fn(),
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );

        const { calls } = confirmExchangeTradeThunkSpy.mock;
        const firstCall: (typeof calls)[number] = calls[0];
        const [confirmTradeThunkArgs] = firstCall;

        expect(result.meta.requestStatus).toEqual('fulfilled');
        expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(1);
        expect(
            (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock).mock.calls[0][0],
        ).toEqual(
            expect.objectContaining({
                address: 'to',
                amount: 'value',
                destinationTag: 'partnerPaymentExtraId',
                transactionData: 'data',
                ethereumAdjustGasLimit: expect.any(String),
                recalculateCustomLimit: true,
            }),
        );
        expect(store.getState().wallet.trading.trades).toEqual([]);
        expect(confirmExchangeTradeThunkSpy).toHaveBeenCalledTimes(1);
        expect(confirmTradeThunkArgs.trade?.approvalSendTxHash).toEqual('txid');
        expect(confirmTradeThunkArgs.trade?.status).toEqual('APPROVAL_PENDING');
        expect(nextStep).not.toHaveBeenCalled();
        expect(confirmTradeThunkArgs.nextStep).toBe(nextStep);
    });

    it('should base64→hex convert dexTx.data when account.networkType is solana', async () => {
        const base64Data = Buffer.from('hello', 'utf8').toString('base64');
        const expectedHex = Buffer.from(base64Data, 'base64').toString('hex');

        const quote = getQuote();
        const { store, returnUrl } = getMocks({
            selectedQuote: {
                ...quote,
                dexTx: { ...quote.dexTx, data: base64Data },
            } as TradingExchangeState['selectedQuote'],
        });

        const solanaAccount = { ...accountBtc, networkType: 'solana' } as Account;

        (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock) = jest
            .fn()
            .mockImplementation(
                createThunk('@trading/thunk/recomposeAndSignTx', (_, { fulfillWithValue }) =>
                    fulfillWithValue({ success: true, payload: { txid: 'txid' } }),
                ),
            );
        (confirmExchangeTradeThunk as unknown as jest.Mock).mockImplementation(
            createThunk('@trading-exchange/thunk/confirmTrade', () => undefined),
        );

        await store.dispatch(
            exchangeThunks.sendDexTransactionThunk({
                account: solanaAccount,
                returnUrl,
                decimals: 9,
                shouldSendInSats: false,
                nextStep: jest.fn(),
                triggerAnalyticsTradeConfirmation: jest.fn(),
                processResponseData: jest.fn(),
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );

        expect(
            (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock).mock.calls[0][0]
                .transactionData,
        ).toBe(expectedHex);
    });

    it('should compose from dexTx.to and dexTx.value when Solana dexTx.data is empty', async () => {
        const quote = getQuote();
        const { store, returnUrl } = getMocks({
            selectedQuote: {
                ...quote,
                dexTx: { ...quote.dexTx, data: '' },
            } as TradingExchangeState['selectedQuote'],
        });

        const solanaAccount = { ...accountBtc, networkType: 'solana' } as Account;

        (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock) = jest
            .fn()
            .mockImplementation(
                createThunk('@trading/thunk/recomposeAndSignTx', (_, { fulfillWithValue }) =>
                    fulfillWithValue({ success: true, payload: { txid: 'txid' } }),
                ),
            );
        (confirmExchangeTradeThunk as unknown as jest.Mock).mockImplementation(
            createThunk('@trading-exchange/thunk/confirmTrade', () => undefined),
        );

        await store.dispatch(
            exchangeThunks.sendDexTransactionThunk({
                account: solanaAccount,
                returnUrl,
                decimals: 9,
                shouldSendInSats: false,
                nextStep: jest.fn(),
                triggerAnalyticsTradeConfirmation: jest.fn(),
                processResponseData: jest.fn(),
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );

        const [recomposeArgs] = (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock).mock
            .calls[0];
        expect(recomposeArgs).toEqual(
            expect.objectContaining({ address: 'to', amount: 'value', transactionData: undefined }),
        );
    });

    it('should compose a transfer to sendAddress when the dex quote has no dexTx', async () => {
        const { store, returnUrl, account } = getMocks({
            selectedQuote: {
                ...getQuote(),
                dexTx: undefined,
                status: 'CONFIRM',
                sendAddress: 'depositAddress',
                sendStringAmount: '20.047681',
            } as TradingExchangeState['selectedQuote'],
        });

        (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock) = jest
            .fn()
            .mockImplementation(
                createThunk('@trading/thunk/recomposeAndSignTx', (_, { fulfillWithValue }) =>
                    fulfillWithValue({ success: true, payload: { txid: 'txid' } }),
                ),
            );
        (confirmExchangeTradeThunk as unknown as jest.Mock).mockImplementation(
            createThunk('@trading-exchange/thunk/confirmTrade', () => undefined),
        );

        const result = await store.dispatch(
            exchangeThunks.sendDexTransactionThunk({
                account,
                returnUrl,
                decimals: 6,
                shouldSendInSats: false,
                nextStep: jest.fn(),
                triggerAnalyticsTradeConfirmation: jest.fn(),
                processResponseData: jest.fn(),
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );
        const [recomposeArgs] = (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock).mock
            .calls[0];

        expect(result.meta.requestStatus).toEqual('fulfilled');
        expect(recomposeArgs).toEqual(
            expect.objectContaining({
                address: 'depositAddress',
                amount: '20.047681',
                destinationTag: 'partnerPaymentExtraId',
            }),
        );
        expect(recomposeArgs.transactionData).toBeUndefined();
        expect(recomposeArgs.ethereumAdjustGasLimit).toBeUndefined();
    });

    it('should not recalculate the custom fee limit for a bitcoin PSBT', async () => {
        const { store, returnUrl } = getMocks();

        (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock) = jest
            .fn()
            .mockImplementation(
                createThunk('@trading/thunk/recomposeAndSignTx', (_, { fulfillWithValue }) =>
                    fulfillWithValue({ success: true, payload: { txid: 'txid' } }),
                ),
            );
        (confirmExchangeTradeThunk as unknown as jest.Mock).mockImplementation(
            createThunk('@trading-exchange/thunk/confirmTrade', () => undefined),
        );

        await store.dispatch(
            exchangeThunks.sendDexTransactionThunk({
                account: accountBtc as Account,
                returnUrl,
                decimals: 8,
                shouldSendInSats: false,
                nextStep: jest.fn(),
                triggerAnalyticsTradeConfirmation: jest.fn(),
                processResponseData: jest.fn(),
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );

        expect(
            (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock).mock.calls[0][0]
                .recalculateCustomLimit,
        ).toBe(false);
    });

    it('should successfully call confirmTradeThunk for making trade', async () => {
        const { store, returnUrl, account } = getMocks({
            selectedQuote: {
                ...getQuote(),
                status: 'CONFIRM',
                approvalType: 'INFINITE',
            },
        });

        const dateString = new Date().toISOString();
        jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => dateString);

        (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock) = jest
            .fn()
            .mockImplementation(
                createThunk('@trading/thunk/recomposeAndSignTx', (_, { fulfillWithValue }) =>
                    fulfillWithValue({ success: true, payload: { txid: 'txid' } }),
                ),
            );

        const confirmExchangeTradeThunkSpy = (
            confirmExchangeTradeThunk as unknown as jest.Mock
        ).mockImplementation(createThunk('@trading-exchange/thunk/confirmTrade', () => undefined));

        const nextStep = jest.fn();
        const result = await store.dispatch(
            exchangeThunks.sendDexTransactionThunk({
                account,
                returnUrl,
                decimals: 18,
                shouldSendInSats: false,
                nextStep,
                triggerAnalyticsTradeConfirmation: jest.fn(),
                processResponseData: jest.fn(),
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );

        const { calls } = confirmExchangeTradeThunkSpy.mock;
        const firstCall: (typeof calls)[number] = calls[0];
        const [confirmTradeThunkArgs] = firstCall;
        const { trade } = confirmTradeThunkArgs;

        expect(result.meta.requestStatus).toEqual('fulfilled');
        expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(1);
        expect(
            (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock).mock.calls[0][0],
        ).toEqual(
            expect.objectContaining({
                address: 'to',
                amount: 'value',
                destinationTag: 'partnerPaymentExtraId',
                transactionData: 'data',
                ethereumAdjustGasLimit: expect.any(String),
                recalculateCustomLimit: true,
            }),
        );
        expect(store.getState().wallet.trading.trades).toEqual([
            {
                tradeType: 'exchange',
                date: dateString,
                data: trade,
                key: trade?.orderId,
            },
        ]);
        expect(confirmExchangeTradeThunkSpy).toHaveBeenCalledTimes(1);
        expect(trade?.receiveTxHash).toEqual('txid');
        expect(trade?.status).toEqual('CONFIRMING');
        expect(store.getState().wallet.trading.exchange.transactionId).toEqual(trade?.orderId);
        expect(nextStep).toHaveBeenCalledTimes(1);
        expect(confirmTradeThunkArgs.nextStep).toBeUndefined();
    });

    it.each([true, false])(
        'should save the trade with MEV protection %s as the swap was pushed',
        async isMevProtected => {
            const { store, returnUrl, account } = getMocks({
                selectedQuote: {
                    ...getQuote(),
                    status: 'CONFIRM',
                    approvalType: 'INFINITE',
                },
            });

            (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock) = jest
                .fn()
                .mockImplementation(
                    createThunk('@trading/thunk/recomposeAndSignTx', (_, { fulfillWithValue }) =>
                        fulfillWithValue({
                            success: true,
                            payload: { txid: 'txid', isMevProtected },
                        }),
                    ),
                );
            (confirmExchangeTradeThunk as unknown as jest.Mock).mockImplementation(
                createThunk('@trading-exchange/thunk/confirmTrade', () => undefined),
            );

            await store.dispatch(
                exchangeThunks.sendDexTransactionThunk({
                    account,
                    returnUrl,
                    decimals: 18,
                    shouldSendInSats: false,
                    nextStep: jest.fn(),
                    triggerAnalyticsTradeConfirmation: jest.fn(),
                    processResponseData: jest.fn(),
                    signAndPushSendFormTransaction: jest.fn(),
                }),
            );

            expect(store.getState().wallet.trading.trades).toEqual([
                expect.objectContaining({ isMevProtected }),
            ]);
        },
    );
});
