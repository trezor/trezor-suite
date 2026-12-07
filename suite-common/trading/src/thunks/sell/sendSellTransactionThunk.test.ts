import { combineReducers } from '@reduxjs/toolkit';
import { type SellFiatTrade } from 'invity-api';

import { deviceInitialState } from '@suite-common/device';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import {
    blockchainInitialState,
    feesInitialState,
    initialWalletSettingsState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { createThunk } from '@trezor/redux-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { mockTradingQueryClient } from '../../../mocks';
import { accountBtc } from '../../__fixtures__/utils';
import { type TradingSellState, sellInitialState } from '../../reducers/sellReducer';
import { initialState, tradingActions } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import { tradeApi } from '../../tradeApi';
import { sellUtilsFixtures } from '../../utils/sell/__fixtures__/sellUtils';
import { tradingThunks } from '../common';
import {
    type SendSellTransactionThunkDeps,
    type SendSellTransactionThunkState,
} from './sendSellTransactionThunk';
import { type TradingError, type TradingTransactionSell } from '../../types';

import { sellThunks } from './index';

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

describe('sendSellTransactionThunk', () => {
    const date = new Date('2025-04-09');
    const dateISO = date.toISOString();

    beforeEach(() => {
        jest.spyOn(tradingThunks, 'recomposeAndSignTxThunk').mockImplementation(
            createThunk('@trading/thunk/recomposeAndSignTx', (_, { fulfillWithValue }) =>
                fulfillWithValue({
                    success: true,
                    payload: {
                        txid: 'txid',
                    },
                }),
            ),
        );
    });

    beforeAll(() => {
        jest.useFakeTimers();
        jest.setSystemTime(date);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    const getQuote = () =>
        ({
            ...sellUtilsFixtures.MIN_MAX_QUOTES_OK[0],
            orderId: 'orderId',
            cryptoStringAmount: '0.01',
            destinationAddress: 'destinationAddress',
            destinationPaymentExtraId: 'extraId',
        }) as SellFiatTrade;

    const getMocks = (initialSellState?: Partial<TradingSellState>) => {
        const { store } = createTestCompositionRoot<
            SendSellTransactionThunkDeps,
            SendSellTransactionThunkState
        >({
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
                        sell: {
                            ...sellInitialState,
                            selectedQuote: getQuote(),
                            ...initialSellState,
                        },
                    },
                },
            },
            services: () => ({ queryClient: mockTradingQueryClient() }),
        }).services;

        const account = accountBtc as Account;
        const trade: TradingTransactionSell = {
            tradeType: 'sell' as const,
            date: new Date().toISOString(),
            key: getQuote().orderId,
            data: getQuote(),
            sendAccountKey: mockAccountKey({ descriptor: 'xxx' }),
        };
        const mockNextStep = jest.fn();

        return { store, account, trade, mockNextStep };
    };

    describe('should return error', () => {
        it.each([
            ['when trade data is undefined', { trade: undefined }],
            ['when trade data has not orderId', { trade: {} }],
            ['when trade data has not cryptoStringAmount', { trade: { orderId: 'orderId' } }],
            [
                'when trade data has not destinationAddress',
                { trade: { orderId: 'orderId', cryptoStringAmount: '1' } },
            ],
        ])('%s', async (_, tradeTest) => {
            const { store, account, mockNextStep } = getMocks();

            jest.spyOn(tradeApi, 'doSellConfirm');

            const result = await store.dispatch(
                sellThunks.sendTransactionThunk({
                    account,
                    trade: {
                        ...(tradeTest.trade as SellFiatTrade),
                    },
                    decimals: getNetwork(account.symbol).decimals,
                    shouldSendInSats: false,
                    nextStep: mockNextStep,
                    signAndPushSendFormTransaction: jest.fn(),
                }),
            );

            const tradingState = store.getState().wallet.trading;

            expect(tradingState.modalAccountKey).toBe(account.key);
            expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(0);
            expect(tradeApi.doSellConfirm).toHaveBeenCalledTimes(0);
            expect(mockNextStep).not.toHaveBeenCalled();
            expect(tradingState.trades).toEqual([]);
            expect(tradingState.sell.transactionId).toBeUndefined();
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
        ])('%s', async (_, recomposeAndSignPayload, expectedPayload) => {
            const { store, account, trade, mockNextStep } = getMocks();

            jest.spyOn(tradingThunks, 'recomposeAndSignTxThunk').mockImplementation(
                createThunk(
                    '@trading/thunk/recomposeAndSignTx',
                    (_, { rejectWithValue }) =>
                        rejectWithValue(recomposeAndSignPayload as any) as unknown as Promise<any>,
                ),
            );

            jest.spyOn(tradeApi, 'doSellConfirm');

            const result = await store.dispatch(
                sellThunks.sendTransactionThunk({
                    account,
                    trade: { ...trade.data },
                    decimals: getNetwork(account.symbol).decimals,
                    shouldSendInSats: false,
                    nextStep: mockNextStep,
                    signAndPushSendFormTransaction: jest.fn(),
                }),
            );
            const tradingState = store.getState().wallet.trading;

            expect(tradingState.modalAccountKey).toBe(account.key);
            expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(1);
            expect(tradeApi.doSellConfirm).toHaveBeenCalledTimes(0);
            expect(mockNextStep).not.toHaveBeenCalled();
            expect(tradingState.trades).toEqual([]);
            expect(tradingState.sell.transactionId).toBeUndefined();
            expect(result.meta.requestStatus).toEqual('rejected');
            expect(result.payload).toEqual(expectedPayload);
        });
    });

    describe('should return error after request API', () => {
        it.each<[string, unknown, TradingError]>([
            ['when response is undefined', undefined, { type: 'error', code: 'no-response' }],
            [
                'when response error is present',
                { error: 'Error message' },
                {
                    type: 'error',
                    code: 'invalid-response',
                    cause: { source: 'invity', message: 'Error message' },
                },
            ],
            [
                'when response status is not filled',
                { status: undefined, orderId: 'orderId' },
                { type: 'error', code: 'invalid-response' },
            ],
            [
                'when response orderId is not filled',
                { status: 'SUBMITTED', orderId: undefined },
                { type: 'error', code: 'invalid-response' },
            ],
        ])('%s', async (_, response, expectedPayload) => {
            const { store, account, trade, mockNextStep } = getMocks();

            tradeApi.doSellConfirm = () => Promise.resolve(response as unknown as SellFiatTrade);

            const result = await store.dispatch(
                sellThunks.sendTransactionThunk({
                    account,
                    trade: { ...trade.data },
                    decimals: getNetwork(account.symbol).decimals,
                    shouldSendInSats: false,
                    nextStep: mockNextStep,
                    signAndPushSendFormTransaction: jest.fn(),
                }),
            );
            const tradingState = store.getState().wallet.trading;

            expect(tradingState.modalAccountKey).toBe(account.key);
            expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(1);
            expect(mockNextStep).not.toHaveBeenCalled();
            expect(tradingState.trades).toEqual([]);
            expect(tradingState.sell.transactionId).toBeUndefined();
            expect(result.meta.requestStatus).toEqual('rejected');
            expect(result.payload).toEqual(expectedPayload);
        });
    });

    it('should confirm the sell with the API key the trade was created with', async () => {
        const { store, account, trade, mockNextStep } = getMocks();
        const tradeApiKey = 'ef'.repeat(32);
        store.dispatch(tradingActions.saveTrade({ ...trade, apiKey: tradeApiKey }));
        const doSellConfirmSpy = jest
            .spyOn(tradeApi, 'doSellConfirm')
            .mockResolvedValue({ ...trade.data, status: 'SUBMITTED', orderId: 'orderId' });

        await store.dispatch(
            sellThunks.sendTransactionThunk({
                account,
                trade: { ...trade.data },
                decimals: getNetwork(account.symbol).decimals,
                shouldSendInSats: false,
                nextStep: mockNextStep,
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );

        expect(doSellConfirmSpy).toHaveBeenCalledWith(
            expect.objectContaining({ orderId: 'orderId', txid: 'txid' }),
            tradeApiKey,
        );
    });

    it('should send transaction, save trade and call next step', async () => {
        const { store, account, trade, mockNextStep } = getMocks();
        const responseData = {
            ...trade.data,
            error: undefined,
            status: 'SUBMITTED',
            orderId: 'orderId',
        } as SellFiatTrade;

        tradeApi.doSellConfirm = () => Promise.resolve(responseData);

        const result = await store.dispatch(
            sellThunks.sendTransactionThunk({
                account,
                trade: { ...trade.data },
                decimals: getNetwork(account.symbol).decimals,
                shouldSendInSats: false,
                nextStep: mockNextStep,
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );
        const tradingState = store.getState().wallet.trading;

        expect(tradingState.modalAccountKey).toBe(account.key);
        expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(1);
        expect(tradingState.trades).toEqual([
            {
                tradeType: 'sell',
                date: dateISO,
                data: {
                    ...responseData,
                },
                key: responseData.orderId,
                sendAccountKey: accountBtc.key,
            },
        ]);
        expect(tradingState.sell.transactionId).toBe('orderId');
        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(result.meta.requestStatus).toEqual('fulfilled');
    });

    it('should send transaction, save trade and call next step with shouldSendInSats true', async () => {
        const { store, account, trade, mockNextStep } = getMocks();
        const responseData = {
            ...trade.data,
            error: undefined,
            status: 'SUBMITTED',
            orderId: 'orderId',
        } as SellFiatTrade;

        tradeApi.doSellConfirm = () => Promise.resolve(responseData);

        const result = await store.dispatch(
            sellThunks.sendTransactionThunk({
                account,
                trade: { ...trade.data },
                decimals: getNetwork(account.symbol).decimals,
                shouldSendInSats: true,
                nextStep: mockNextStep,
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );
        const tradingState = store.getState().wallet.trading;
        const mockedRecomposeAndSignTxThunk =
            tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock;

        expect(tradingState.modalAccountKey).toBe(account.key);
        expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(1);
        expect(mockedRecomposeAndSignTxThunk.mock.calls[0][0].amount).toBe('1000000');
        expect(tradingState.trades).toEqual([
            {
                tradeType: 'sell',
                date: dateISO,
                data: {
                    ...responseData,
                },
                key: responseData.orderId,
                sendAccountKey: accountBtc.key,
            },
        ]);
        expect(tradingState.sell.transactionId).toBe('orderId');
        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(result.meta.requestStatus).toEqual('fulfilled');
    });

    it('should send transaction, save trade and call next step with fallback selectedQuote', async () => {
        const { store, account, trade, mockNextStep } = getMocks({
            selectedQuote: {
                ...getQuote(),
                exchange: undefined,
            },
        });
        const responseData = {
            ...trade.data,
            error: undefined,
            status: 'SUBMITTED',
            orderId: 'orderId',
        } as SellFiatTrade;

        tradeApi.doSellConfirm = () => Promise.resolve(responseData);

        const result = await store.dispatch(
            sellThunks.sendTransactionThunk({
                account,
                trade: undefined,
                decimals: getNetwork(account.symbol).decimals,
                shouldSendInSats: true,
                nextStep: mockNextStep,
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );
        const tradingState = store.getState().wallet.trading;
        const mockedRecomposeAndSignTxThunk =
            tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock;

        expect(tradingState.modalAccountKey).toBe(account.key);
        expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(1);
        expect(mockedRecomposeAndSignTxThunk.mock.calls[0][0].amount).toBe('1000000');
        expect(tradingState.trades).toEqual([
            {
                tradeType: 'sell',
                date: dateISO,
                data: {
                    ...responseData,
                },
                key: responseData.orderId,
                sendAccountKey: accountBtc.key,
            },
        ]);
        expect(tradingState.sell.transactionId).toBe('orderId');
        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(result.meta.requestStatus).toEqual('fulfilled');
    });
});
