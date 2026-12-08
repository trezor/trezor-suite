import { combineReducers } from '@reduxjs/toolkit';
import { type CryptoId, type ExchangeTrade } from 'invity-api';

import { mockAddressValidator } from '@suite-common/address/mocks';
import { deviceInitialState } from '@suite-common/device';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import {
    blockchainInitialState,
    feesInitialState,
    initialWalletSettingsState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { sendDexTransactionThunk } from './sendDexTransactionThunk';
import {
    type SendTransactionThunkDeps,
    type SendTransactionThunkState,
} from './sendTransactionThunk';
import { mockTradingQueryClient } from '../../../mocks';
import { MIN_MAX_QUOTES_OK } from '../../__fixtures__/exchangeUtils';
import { accountBtc } from '../../__fixtures__/utils';
import { type TradingExchangeState } from '../../reducers/exchangeReducer';
import { initialState } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import { tradeApi } from '../../tradeApi';
import { type TradingError, type TradingTransactionExchange } from '../../types';
import { tradingThunks } from '../common';

import { exchangeThunks } from './index';

jest.mock('./sendDexTransactionThunk', () => {
    const actual = jest.requireActual('./sendDexTransactionThunk');

    return {
        ...actual,
        sendDexTransactionThunk: Object.assign(
            jest.fn(actual.sendDexTransactionThunk),
            actual.sendDexTransactionThunk,
        ),
    };
});

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

describe('sendTransactionThunk', () => {
    beforeEach(() => {
        (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock) = jest
            .fn()
            .mockImplementation(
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
            dexTx: {
                from: 'from',
                to: 'to',
                data: 'data',
                value: 'value',
            },
            status: 'APPROVAL_REQ' as const,
            partnerPaymentExtraId: 'partnerPaymentExtraId',
        };

        return quote;
    };

    const getMocks = (initialExchangeState?: Partial<TradingExchangeState>) => {
        const { store } = createTestCompositionRoot<
            SendTransactionThunkDeps,
            SendTransactionThunkState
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

        const account = accountBtc as Account;

        const trade: TradingTransactionExchange = {
            tradeType: 'exchange' as const,
            date: new Date().toISOString(),
            key: getQuote().orderId,

            data: {
                ...getQuote(),
                sendAddress: '1',
            },
            sendAccountKey: 'xxx' as AccountKey, // Todo: create properly via `createAccountKey()`
            receiveAccountKey: 'yyy' as AccountKey, // Todo: create properly via `createAccountKey()`
        };

        return {
            store,
            returnUrl: 'returnUrl',
            account,
            trade,
        };
    };

    it('should send dex transaction', async () => {
        const { store, returnUrl, account } = getMocks({
            selectedQuote: {
                ...getQuote(),
                isDex: true,
            },
        });

        const sendDexTransactionThunkSpy = (
            sendDexTransactionThunk as unknown as jest.Mock
        ).mockImplementation(
            createThunk('@trading-exchange/thunk/sendDexTransactionThunk', () => undefined),
        );

        const result = await store
            .dispatch(
                exchangeThunks.sendTransactionThunk({
                    account,
                    trade: undefined,
                    returnUrl,
                    setMaxOutputId: undefined,
                    decimals: getNetwork(account.symbol).decimals,
                    shouldSendInSats: false,
                    nextStep: jest.fn(),
                    processResponseData: jest.fn(),
                    triggerAnalyticsTradeConfirmation: jest.fn(),
                    signAndPushSendFormTransaction: jest.fn(),
                }),
            )
            .unwrap();

        expect(store.getState().wallet.trading.modalAccountKey).toBe(account.key);
        expect(sendDexTransactionThunkSpy).toHaveBeenCalledTimes(1);
        expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(0);
        expect(result).toBeUndefined();
    });

    it('should not send dex transaction and return error when sendDexTransactionThunk is rejected', async () => {
        const { store, returnUrl, account } = getMocks({
            selectedQuote: {
                ...getQuote(),
                isDex: true,
            },
        });
        const rejectValue = {
            type: 'error',
            code: 'cannot-send-transaction',
        };

        const sendDexTransactionThunkSpy = (
            sendDexTransactionThunk as unknown as jest.Mock
        ).mockImplementation(
            createThunk(
                '@trading-exchange/thunk/sendDexTransactionThunk',
                (_, { rejectWithValue }) => rejectWithValue(rejectValue),
            ),
        );

        const result = await store.dispatch(
            exchangeThunks.sendTransactionThunk({
                account,
                trade: undefined,
                returnUrl,
                setMaxOutputId: undefined,
                decimals: getNetwork(account.symbol).decimals,
                shouldSendInSats: false,
                nextStep: jest.fn(),
                processResponseData: jest.fn(),
                triggerAnalyticsTradeConfirmation: jest.fn(),
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );

        expect(store.getState().wallet.trading.modalAccountKey).toBe(account.key);
        expect(sendDexTransactionThunkSpy).toHaveBeenCalledTimes(1);
        expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(0);
        expect(result.meta.requestStatus).toBe('rejected');
        expect(result.payload).toEqual(rejectValue);
    });

    describe('should return error', () => {
        it.each([
            ['when trade data is undefined', { trade: undefined }],
            ['when trade data has not orderId', { trade: {} }],
            ['when trade data has not sendStringAmount', { trade: { orderId: 'orderId' } }],
            [
                'when trade data has not sendAddress',
                { trade: { orderId: 'orderId', sendStringAmount: '1' } },
            ],
        ])('%s', async (_, tradeTest) => {
            const { store, returnUrl, account } = getMocks();
            const sendDexTransactionThunkSpy = sendDexTransactionThunk as unknown as jest.Mock;

            const result = await store.dispatch(
                exchangeThunks.sendTransactionThunk({
                    account,
                    trade: {
                        ...(tradeTest.trade as ExchangeTrade),
                    },
                    returnUrl,
                    decimals: getNetwork(account.symbol).decimals,
                    shouldSendInSats: false,
                    nextStep: jest.fn(),
                    triggerAnalyticsTradeConfirmation: jest.fn(),
                    processResponseData: jest.fn(),
                    signAndPushSendFormTransaction: jest.fn(),
                }),
            );

            expect(store.getState().wallet.trading.modalAccountKey).toBe(account.key);
            expect(sendDexTransactionThunkSpy).toHaveBeenCalledTimes(0);
            expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(0);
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
                'when the signing was cancelled on the device',
                { type: 'sign-cancelled', code: 'cannot-send-transaction' },
                { type: 'sign-cancelled', code: 'cannot-send-transaction' },
            ],
        ])('%s', async (_, recomposeAndSignPayload, expectedPayload) => {
            const { store, returnUrl, account, trade } = getMocks();

            const sendDexTransactionThunkSpy = sendDexTransactionThunk as unknown as jest.Mock;
            (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock) = jest
                .fn()
                .mockImplementation(
                    createThunk('@trading/thunk/recomposeAndSignTx', (_, { rejectWithValue }) =>
                        rejectWithValue(recomposeAndSignPayload),
                    ),
                );

            const result = await store.dispatch(
                exchangeThunks.sendTransactionThunk({
                    account,
                    trade: trade.data,
                    returnUrl,
                    decimals: getNetwork(account.symbol).decimals,
                    shouldSendInSats: false,
                    nextStep: jest.fn(),
                    triggerAnalyticsTradeConfirmation: jest.fn(),
                    processResponseData: jest.fn(),
                    signAndPushSendFormTransaction: jest.fn(),
                }),
            );

            expect(store.getState().wallet.trading.modalAccountKey).toBe(account.key);
            expect(sendDexTransactionThunkSpy).toHaveBeenCalledTimes(0);
            expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(1);
            expect(result.meta.requestStatus).toEqual('rejected');
            expect(result.payload).toEqual(expectedPayload);
        });
    });

    it('should send transaction, save trade and call next step', async () => {
        const { store, returnUrl, account, trade } = getMocks({
            selectedQuote: {
                ...getQuote(),
                partnerPaymentExtraId: undefined,
            },
        });

        const mockNextStep = jest.fn();
        const dateString = new Date().toISOString();
        jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => dateString);
        const sendDexTransactionThunkSpy = sendDexTransactionThunk as unknown as jest.Mock;
        jest.spyOn(tradeApi, 'getCurrentApiKey').mockReturnValue('trade-api-key');

        const result = await store.dispatch(
            exchangeThunks.sendTransactionThunk({
                account,
                trade: {
                    ...trade.data,
                    partnerPaymentExtraId: undefined,
                },
                returnUrl,
                decimals: getNetwork(account.symbol).decimals,
                shouldSendInSats: true,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: jest.fn(),
                processResponseData: jest.fn(),
                signAndPushSendFormTransaction: jest.fn(),
            }),
        );

        expect(store.getState().wallet.trading.modalAccountKey).toBe(account.key);
        expect(sendDexTransactionThunkSpy).toHaveBeenCalledTimes(0);
        expect(tradingThunks.recomposeAndSignTxThunk).toHaveBeenCalledTimes(1);
        const recomposeCallArg = (tradingThunks.recomposeAndSignTxThunk as unknown as jest.Mock)
            .mock.calls[0][0];
        expect(recomposeCallArg).toEqual(
            expect.objectContaining({
                address: '1',
                amount: '1200000000',
                destinationTag: undefined,
            }),
        );
        expect(recomposeCallArg.transactionData).toBeUndefined();
        expect(recomposeCallArg.ethereumAdjustGasLimit).toBeUndefined();
        expect(recomposeCallArg.recalculateCustomLimit).toBeUndefined();
        expect(store.getState().wallet.trading.trades).toEqual([
            {
                tradeType: 'exchange',
                date: dateString,
                data: {
                    ...trade.data,
                    receiveTxHash: 'txid',
                    partnerPaymentExtraId: undefined,
                },
                key: trade.data.orderId,
                sendTxid: 'txid',
                apiKey: 'trade-api-key',
            },
        ]);
        expect(store.getState().wallet.trading.exchange.transactionId).toBe(trade.data.orderId);
        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(result.meta.requestStatus).toEqual('fulfilled');
    });
});
