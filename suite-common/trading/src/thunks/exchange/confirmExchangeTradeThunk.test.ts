import { combineReducers } from '@reduxjs/toolkit';
import { type CryptoId, type ExchangeTrade } from 'invity-api';

import { mockAddressValidator } from '@suite-common/address/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mockActionType } from '@trezor/redux-utils/mocks';

import {
    type ConfirmExchangeTradeThunkDeps,
    type ConfirmExchangeTradeThunkState,
} from './confirmExchangeTradeThunk';
import { mockTradingQueryClient } from '../../../mocks';
import { MIN_MAX_QUOTES_OK } from '../../__fixtures__/exchangeUtils';
import { accountBtc } from '../../__fixtures__/utils';
import { type TradingExchangeState } from '../../reducers/exchangeReducer';
import { initialState } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import { tradeApi } from '../../tradeApi';
import { getUnusedAddressFromAccount } from '../../utils';
import type { LogErrorThunkProps } from '../common/logErrorThunk';

import { exchangeThunks } from './index';

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});
const RECEIVE_ADDRESS = 'receiveAddress';
const ETH_ADDRESS = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';

jest.mock('../common/logErrorThunk', () => ({
    logErrorThunk: (props: LogErrorThunkProps) => ({
        type: 'mockedLogErrorThunk',
        payload: props,
    }),
}));

describe('confirmExchangeTradeThunk', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    jest.mock('../../tradeApi');

    const getMocks = (initialExchangeState?: Partial<TradingExchangeState>) => {
        const quoteNotTyped = MIN_MAX_QUOTES_OK[0];
        if (!quoteNotTyped) throw new Error('Missing test fixture');
        const quote = {
            ...quoteNotTyped,
            send: quoteNotTyped.send as CryptoId,
            receive: quoteNotTyped.receive as CryptoId,
        };
        const { store } = createTestCompositionRoot<
            ConfirmExchangeTradeThunkDeps,
            ConfirmExchangeTradeThunkState
        >({
            reducer: combineReducers({
                wallet: combineReducers({
                    trading: tradingReducer,
                }),
            }),
            preloadedState: {
                wallet: {
                    trading: {
                        ...initialState,
                        exchange: {
                            ...initialState.exchange,
                            selectedQuote: MIN_MAX_QUOTES_OK[1],
                            quotesRequest: {
                                send: quote.send,
                                receive: quote.receive,
                                sendStringAmount: quote.sendStringAmount,
                                dex: 'enable',
                            },
                            ...(initialExchangeState ?? {}),
                        },
                    },
                },
            },
            services: () => ({
                queryClient: mockTradingQueryClient(),
                networks: {
                    addressValidator: mockAddressValidator({
                        isAddressValid: jest.fn(
                            (symbol, address) => address === RECEIVE_ADDRESS && symbol === 'btc',
                        ),
                    }),
                },
            }),
        }).services;

        const mockProcessResponseData = jest.fn();
        const mockTriggerAnalyticsTradeConfirmation = jest.fn();
        const mockNextStep = jest.fn();

        const account = accountBtc as Account;

        const trade = {
            ...quote,
            quoteId: 'quoteId',
            fromAddress: 'fromAddress',
        };

        return {
            store,
            returnUrl: 'returnUrl',
            receiveAddress: RECEIVE_ADDRESS,
            account,
            trade,
            mockProcessResponseData,
            mockTriggerAnalyticsTradeConfirmation,
            mockNextStep,
        };
    };

    it('should return false from confirmation when quotesRequest is undefined', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks({ quotesRequest: undefined });

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { exchange } = store.getState().wallet.trading;

        expect(exchange.quotesRequest).toBeUndefined();
        expect(store.getActions().length).toEqual(2); // loadings
        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(exchange.isLoading).toBeFalsy();
        expect(!!response).toBeFalsy();
    });

    it('should return false from confirmation when refundAddress is undefined', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account: {
                        ...account,
                        addresses: undefined,
                    } as Account,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { exchange } = store.getState().wallet.trading;

        expect(store.getActions().length).toEqual(2); // loadings
        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(exchange.isLoading).toBeFalsy();
        expect(!!response).toBeFalsy();
    });

    it('should return false from confirmation when trade is undefined', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks({ selectedQuote: undefined });

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { exchange } = store.getState().wallet.trading;

        expect(store.getActions().length).toEqual(2); // loadings
        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(exchange.isLoading).toBeFalsy();
        expect(exchange.selectedQuote).toBeUndefined();
        expect(!!response).toBeFalsy();
    });

    it('should return false from confirmation when trade.quoteId is undefined (using default selectedQuote)', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { exchange } = store.getState().wallet.trading;

        expect(store.getActions().length).toEqual(2); // loadings
        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(exchange.isLoading).toBeFalsy();
        expect(!!response).toBeFalsy();
    });

    it('should reject the confirmation when response is undefined', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        tradeApi.doExchangeTrade = () => Promise.resolve(undefined as unknown as ExchangeTrade);

        const action = await store.dispatch(
            exchangeThunks.confirmTradeThunk({
                returnUrl,
                receiveAddress,
                account,
                trade,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        const { exchange } = store.getState().wallet.trading;
        const actionToast = store
            .getActions()
            .find(storeAction => storeAction.type === 'mockedLogErrorThunk');

        expect(actionToast?.payload).toEqual({
            errorMessage: 'No response from the server',
            tradingType: 'exchange',
            shouldSetLastErrorMessage: false,
        });

        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(store.getActions().length).toEqual(5);
        expect(exchange.transactionId).toBeUndefined();
        expect(exchange.isLoading).toBeFalsy();
        expect(exchange.selectedQuote).toEqual(MIN_MAX_QUOTES_OK[1]);
        expect(action.payload).toEqual({ type: 'error', code: 'no-response' });
    });

    describe('receive address network guard', () => {
        it('should not call the API when the receive address is not valid for the receive network', async () => {
            const {
                store,
                returnUrl,
                account,
                trade,
                mockProcessResponseData,
                mockNextStep,
                mockTriggerAnalyticsTradeConfirmation,
            } = getMocks();
            const doExchangeTradeSpy = jest.fn();
            tradeApi.doExchangeTrade = doExchangeTradeSpy;

            const response = await store
                .dispatch(
                    exchangeThunks.confirmTradeThunk({
                        returnUrl,
                        receiveAddress: ETH_ADDRESS,
                        account,
                        trade,
                        nextStep: mockNextStep,
                        triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                        processResponseData: mockProcessResponseData,
                    }),
                )
                .unwrap();

            const logErrorAction = store
                .getActions()
                .find(action => action.type === 'mockedLogErrorThunk');

            expect(doExchangeTradeSpy).not.toHaveBeenCalled();
            expect(logErrorAction?.payload).toEqual({
                errorMessage: 'Receive address does not match the receive network',
                tradingType: 'exchange',
            });
            expect(response).toBeUndefined();
        });

        it('should not move to the send step when the response receive address is not valid for the receive network', async () => {
            const {
                store,
                returnUrl,
                receiveAddress,
                account,
                trade,
                mockProcessResponseData,
                mockNextStep,
                mockTriggerAnalyticsTradeConfirmation,
            } = getMocks();
            const tradeResponse = {
                ...trade,
                status: 'CONFIRM',
                orderId: 'orderId',
                isDex: true,
                receiveAddress: ETH_ADDRESS,
            } as ExchangeTrade;
            tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

            const response = await store
                .dispatch(
                    exchangeThunks.confirmTradeThunk({
                        returnUrl,
                        receiveAddress,
                        account,
                        trade,
                        nextStep: mockNextStep,
                        triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                        processResponseData: mockProcessResponseData,
                    }),
                )
                .unwrap();

            const { exchange } = store.getState().wallet.trading;
            const logErrorAction = store
                .getActions()
                .find(action => action.type === 'mockedLogErrorThunk');

            expect(logErrorAction?.payload).toEqual({
                errorMessage: 'Receive address does not match the receive network',
                tradingType: 'exchange',
            });
            expect(exchange.selectedQuote).not.toEqual(tradeResponse);
            expect(exchange.formStep).not.toEqual('SEND_TRANSACTION');
            expect(response).toBeUndefined();
        });

        it('should save an already submitted trade even when its receive address does not match the receive network', async () => {
            const {
                store,
                returnUrl,
                account,
                trade,
                mockProcessResponseData,
                mockNextStep,
                mockTriggerAnalyticsTradeConfirmation,
            } = getMocks();
            const tradeResponse = {
                ...trade,
                status: 'CONFIRMING',
                orderId: 'orderId',
                receiveAddress: ETH_ADDRESS,
            } as ExchangeTrade;
            tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

            await store
                .dispatch(
                    exchangeThunks.confirmTradeThunk({
                        returnUrl,
                        receiveAddress: ETH_ADDRESS,
                        account,
                        trade,
                        isTradeSubmitted: true,
                        nextStep: mockNextStep,
                        triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                        processResponseData: mockProcessResponseData,
                    }),
                )
                .unwrap();

            const { trading } = store.getState().wallet;

            expect(trading.exchange.transactionId).toBe('orderId');
            expect(trading.trades).toEqual([
                expect.objectContaining({ key: 'orderId', data: tradeResponse }),
            ]);
        });
    });

    it('should return undefined when request is aborted', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        tradeApi.doExchangeTrade = () =>
            new Promise<ExchangeTrade>(resolve => {
                resolve(undefined as unknown as ExchangeTrade);
            });

        const promise = store.dispatch(
            exchangeThunks.confirmTradeThunk({
                returnUrl,
                receiveAddress,
                account,
                trade,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        promise.abort();

        const action = await promise;

        expect(exchangeThunks.confirmTradeThunk.rejected.match(action)).toBe(true);

        if (!exchangeThunks.confirmTradeThunk.rejected.match(action)) {
            throw new Error('Expected confirmTradeThunk to be rejected');
        }

        expect(action.meta.aborted).toBe(true);
        expect(action.payload).toBeUndefined();
    });

    describe('should reject the confirmation without changing the selected quote', () => {
        it.each([
            [
                'when response.error is defined',
                { error: 'Server error' },
                { code: 'unknown', message: 'Server error' },
                {
                    type: 'error',
                    code: 'invalid-response',
                    cause: { source: 'invity', message: 'Server error' },
                },
            ],
            [
                'when response.state is undefined',
                { status: undefined },
                { code: 'unknown' },
                { type: 'error', code: 'invalid-response' },
            ],
            [
                'when response.orderId is undefined',
                { orderId: undefined },
                { code: 'unknown' },
                { type: 'error', code: 'invalid-response' },
            ],
            [
                'when response.status is ERROR',
                { status: 'ERROR' },
                { code: 'unknown' },
                { type: 'error', code: 'invalid-response' },
            ],
            [
                'when response has errorDetails but no error string',
                {
                    status: 'ERROR',
                    errorDetails: {
                        origin: 'partner',
                        externalCode: '-100',
                        code: 'invalid_amount',
                        amount: { key: 'BTC', value: '0.00001', min: '0.001', max: '5' },
                    },
                },
                {
                    code: 'invalid_amount',
                    message: '-100',
                    values: { min: '0.001', max: '5' },
                },
                {
                    type: 'error',
                    code: 'invalid-response',
                    cause: { source: 'invity', message: '-100' },
                },
            ],
        ])(`%s`, async (_, mockResponse, expectedErrorMessage, expectedRejectValue) => {
            const {
                store,
                returnUrl,
                receiveAddress,
                account,
                trade,
                mockProcessResponseData,
                mockNextStep,
                mockTriggerAnalyticsTradeConfirmation,
            } = getMocks();
            const tradeResponse = { ...trade, ...mockResponse } as ExchangeTrade;

            tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

            const action = await store.dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            );

            const { exchange } = store.getState().wallet.trading;
            const actionToast = store
                .getActions()
                .find(storeAction => storeAction.type === 'mockedLogErrorThunk');

            expect(actionToast?.payload).toEqual({
                tradingType: 'exchange',
                errorMessage: expectedErrorMessage,
                shouldSetLastErrorMessage: false,
            });

            expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
            expect(store.getActions().length).toEqual(5);
            expect(exchange.transactionId).toBeUndefined();

            expect(exchange.isLoading).toBeFalsy();
            expect(exchange.selectedQuote).toEqual(MIN_MAX_QUOTES_OK[1]);
            expect(exchangeThunks.confirmTradeThunk.rejected.match(action)).toBe(true);
            expect(action.payload).toEqual(expectedRejectValue);
        });
    });

    it('should reject the confirmation and keep the selected quote when the trade request fails', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();
        const errorResponse: ExchangeTrade = {
            error: 'Error: Request rejected with status 500',
            exchange: 'changelly',
        };

        tradeApi.doExchangeTrade = () => Promise.resolve(errorResponse);

        const action = await store.dispatch(
            exchangeThunks.confirmTradeThunk({
                returnUrl,
                receiveAddress,
                account,
                trade,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        const { exchange } = store.getState().wallet.trading;

        expect(exchange.selectedQuote).toEqual(MIN_MAX_QUOTES_OK[1]);
        expect(action.payload).toEqual({
            type: 'error',
            code: 'invalid-response',
            cause: { source: 'invity', message: 'Error: Request rejected with status 500' },
        });
    });

    it('should route a failed submitted trade with orderId to the detail page instead of a toast', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        const dateString = new Date().toISOString();
        jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => dateString);

        const mockResponse = {
            status: 'ERROR',
            orderId: 'orderId',
            error: 'Server error',
        };
        const tradeResponse = { ...trade, ...mockResponse } as ExchangeTrade;

        tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade,
                    isTradeSubmitted: true,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { trading } = store.getState().wallet;
        const { exchange } = trading;

        const toastAction = store
            .getActions()
            .find(action => action.type === 'mockedLogErrorThunk');

        expect(toastAction).toBeUndefined();
        expect(exchange.transactionId).toBe(mockResponse.orderId);
        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(trading.trades[0]).toEqual({
            tradeType: 'exchange',
            date: dateString,
            data: tradeResponse,
            key: mockResponse.orderId,
        });
        expect(!!response).toBeFalsy();
    });

    it('should keep a failed trade with orderId on the form instead of routing to detail when it is not submitted', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        const mockResponse = {
            status: 'ERROR',
            orderId: 'orderId',
            error: 'Server error',
        };
        const tradeResponse = { ...trade, ...mockResponse } as ExchangeTrade;

        tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { trading } = store.getState().wallet;
        const { exchange } = trading;

        const toastAction = store
            .getActions()
            .find(action => action.type === 'mockedLogErrorThunk');

        expect(toastAction?.payload).toEqual({
            tradingType: 'exchange',
            errorMessage: { code: 'unknown', message: 'Server error' },
        });
        expect(exchange.transactionId).toBeUndefined();
        expect(exchange.selectedQuote).toEqual(tradeResponse);
        expect(mockNextStep).not.toHaveBeenCalled();
        expect(trading.trades).toEqual([]);
        expect(!!response).toBeFalsy();
    });

    describe('should return true from confirmation for approval and sign transaction', () => {
        it.each([
            [
                'when response.status is SIGN_DATA',
                {
                    status: 'SIGN_DATA',
                    orderId: 'orderId',
                },
                'SIGN_DATA',
            ],
        ])(`%s`, async (_, mockResponse, step) => {
            const {
                store,
                returnUrl,
                receiveAddress,
                account,
                trade,
                mockProcessResponseData,
                mockNextStep,
                mockTriggerAnalyticsTradeConfirmation,
            } = getMocks();

            const tradeResponse = { ...trade, ...mockResponse } as ExchangeTrade;

            tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

            const response = await store
                .dispatch(
                    exchangeThunks.confirmTradeThunk({
                        returnUrl,
                        receiveAddress,
                        account,
                        trade,
                        nextStep: mockNextStep,
                        triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                        processResponseData: mockProcessResponseData,
                    }),
                )
                .unwrap();

            const { exchange } = store.getState().wallet.trading;

            expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
            expect(store.getActions().length).toEqual(8);
            expect(exchange.transactionId).toBeUndefined();

            expect(exchange.isLoading).toBeFalsy();
            expect(exchange.selectedQuote).toEqual(tradeResponse);
            expect(exchange.formStep).toEqual(step);
            expect(!!response).toBeTruthy();
        });
    });

    it('should return true from confirmation when transaction is confirmed', async () => {
        const NOW = new Date('2026-10-23T10:00:00Z').getTime();
        const dateNowSpy = jest.spyOn(Date, 'now').mockReturnValue(NOW);
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        const mockResponse = {
            status: 'CONFIRM',
            orderId: 'orderId',
        };

        const tradeResponse = { ...trade, ...mockResponse } as ExchangeTrade;

        tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { exchange } = store.getState().wallet.trading;

        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(store.getActions().length).toEqual(9);
        expect(exchange.transactionId).toBeUndefined();
        expect(exchange.isLoading).toBeFalsy();
        expect(exchange.selectedQuote).toEqual(tradeResponse);
        expect(exchange.formStep).toEqual('SEND_TRANSACTION');
        expect(exchange.selectedQuoteTimestamp).toBe(NOW);
        expect(!!response).toBeTruthy();

        dateNowSpy.mockRestore();
    });

    it('should preserve DEX fields omitted by the provider response', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();
        const dexTrade: ExchangeTrade = {
            ...trade,
            isDex: true,
            receiveTxHash: 'dex-swap-hash',
        };
        const tradeResponse: ExchangeTrade = {
            status: 'CONFIRMING',
            orderId: 'orderId',
        };

        tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

        await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade: dexTrade,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        expect(store.getState().wallet.trading.trades).toEqual([
            expect.objectContaining({
                data: expect.objectContaining({
                    isDex: true,
                    receiveTxHash: 'dex-swap-hash',
                    receiveAddress,
                }),
            }),
        ]);
    });

    describe('should return true from confirmation for trade, which is in to confirm state from dex and request approval transaction', () => {
        it('when trade.approvalType is ZERO', async () => {
            const {
                store,
                returnUrl,
                receiveAddress,
                account,
                trade,
                mockProcessResponseData,
                mockNextStep,
                mockTriggerAnalyticsTradeConfirmation,
            } = getMocks();

            const tradeResponse = {
                ...trade,
                status: 'CONFIRM',
                orderId: 'orderId',
                isDex: true,
                approvalType: 'ZERO',
            } as ExchangeTrade;

            tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

            const response = await store
                .dispatch(
                    exchangeThunks.confirmTradeThunk({
                        returnUrl,
                        receiveAddress,
                        account,
                        trade,
                        nextStep: mockNextStep,
                        triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                        processResponseData: mockProcessResponseData,
                    }),
                )
                .unwrap();

            const { exchange } = store.getState().wallet.trading;

            expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
            expect(store.getActions().length).toEqual(9);
            expect(exchange.transactionId).toBeUndefined();
            expect(exchange.isLoading).toBeFalsy();
            expect(exchange.selectedQuote).toEqual(tradeResponse);
            expect(exchange.formStep).toEqual('SEND_TRANSACTION');
            expect(!!response).toBeTruthy();
        });
    });

    it('should return true from confirmation for trade, which is in to confirm state from dex', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        const mockResponse = {
            status: 'CONFIRM',
            orderId: 'orderId',
            isDex: true,
        };

        const tradeResponse = { ...trade, ...mockResponse } as ExchangeTrade;

        tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { exchange } = store.getState().wallet.trading;

        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(store.getActions().length).toEqual(9);
        expect(exchange.transactionId).toBeUndefined();
        expect(exchange.isLoading).toBeFalsy();
        expect(exchange.selectedQuote).toEqual(tradeResponse);
        expect(!!response).toBeTruthy();
    });

    it('should return true from confirmation for trade with status CONFIRMING and SUCCESS and set trade, transactionId and call nextStep', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        const dateString = new Date().toISOString();
        jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => dateString);

        const mockResponse = {
            status: 'SUCCESS',
            orderId: 'orderId',
            isDex: true,
        };

        const tradeResponse = { ...trade, ...mockResponse } as ExchangeTrade;

        tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { trading } = store.getState().wallet;
        const { exchange } = trading;

        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(store.getActions().length).toEqual(9);
        expect(exchange.transactionId).toBe(mockResponse.orderId);
        expect(exchange.isLoading).toBeFalsy();
        expect(exchange.selectedQuote).toEqual(tradeResponse);
        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(trading.trades[0]).toEqual({
            tradeType: 'exchange',
            date: dateString,
            data: tradeResponse,
            key: mockResponse.orderId,
        });
        expect(!!response).toBeTruthy();
    });

    it('should return true from confirmation for trade with status CONFIRMING and SUCCESS and set trade, transactionId and call nextStep when fromAddress in trade is undefined', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        const dateString = new Date().toISOString();
        jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => dateString);

        const mockResponse = {
            status: 'SUCCESS',
            orderId: 'orderId',
            isDex: true,
        };
        const { address: refundAddress } = getUnusedAddressFromAccount(account);

        const tradeWithUndefinedAddress = { ...trade, fromAddress: undefined, isDex: true };
        const tradeResponse = {
            ...trade,
            fromAddress: refundAddress,
            ...mockResponse,
        } as ExchangeTrade;

        tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade: tradeWithUndefinedAddress,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { trading } = store.getState().wallet;
        const { exchange } = trading;

        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(store.getActions().length).toEqual(9);
        expect(exchange.transactionId).toBe(mockResponse.orderId);
        expect(exchange.isLoading).toBeFalsy();
        expect(exchange.selectedQuote).toEqual(exchange.selectedQuote);
        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(trading.trades[0]).toEqual({
            tradeType: 'exchange',
            date: dateString,
            data: { ...tradeResponse, receiveAddress },
            key: mockResponse.orderId,
        });
        expect(!!response).toBeTruthy();
    });

    it('should keep existing DEX trade.fromAddress when quotesRequest.fromAddress is also set', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks({
            quotesRequest: {
                send: 'litecoin' as CryptoId,
                receive: 'bitcoin' as CryptoId,
                sendStringAmount: '12',
                dex: 'enable',
                fromAddress: 'quote-request-from-address',
            },
        });

        const doExchangeTradeSpy = jest.fn().mockResolvedValue({
            ...trade,
            status: 'CONFIRM',
            orderId: 'orderId',
            isDex: true,
        } as ExchangeTrade);
        tradeApi.doExchangeTrade = doExchangeTradeSpy;

        await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade: { ...trade, isDex: true, fromAddress: 'fromAddress' },
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        expect(doExchangeTradeSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                trade: expect.objectContaining({ fromAddress: 'fromAddress' }),
            }),
            expect.anything(),
        );
    });

    it('should use quotesRequest.fromAddress when DEX trade.fromAddress is missing', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks({
            quotesRequest: {
                send: 'litecoin' as CryptoId,
                receive: 'bitcoin' as CryptoId,
                sendStringAmount: '12',
                dex: 'enable',
                fromAddress: 'quote-request-from-address',
            },
        });

        const doExchangeTradeSpy = jest.fn().mockResolvedValue({
            ...trade,
            status: 'CONFIRM',
            orderId: 'orderId',
            isDex: true,
        } as ExchangeTrade);
        tradeApi.doExchangeTrade = doExchangeTradeSpy;

        await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade: { ...trade, isDex: true, fromAddress: undefined },
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        expect(doExchangeTradeSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                trade: expect.objectContaining({ fromAddress: 'quote-request-from-address' }),
            }),
            expect.anything(),
        );
    });

    it('should return true from confirmation for trade, set trade, transactionId and call processResponseData when status CONFIRMING or SUCCESS', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        const dateString = new Date().toISOString();
        jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => dateString);

        const mockResponse = {
            status: 'CONFIRMING',
            orderId: 'orderId',
            isDex: true,
            tradeForm: {
                form: {
                    formMethod: 'GET' as const,
                    formAction: 'action',
                    formTarget: '_blank' as const,
                    fields: {
                        key: 'string',
                    },
                },
            },
        };

        const tradeResponse = { ...trade, ...mockResponse } as ExchangeTrade;

        tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { trading } = store.getState().wallet;
        const { exchange } = trading;

        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(store.getActions().length).toEqual(9);
        expect(exchange.transactionId).toBe(mockResponse.orderId);
        expect(exchange.isLoading).toBeFalsy();
        expect(exchange.selectedQuote).toEqual(exchange.selectedQuote);
        expect(trading.trades[0]).toEqual({
            tradeType: 'exchange',
            date: dateString,
            data: tradeResponse,
            key: mockResponse.orderId,
        });
        expect(mockProcessResponseData).toHaveBeenCalledTimes(1);
        expect(!!response).toBeTruthy();
    });

    it('should return true from confirmation for trade with status LOADING and set trade, transactionId and set step to SEND_TRANSACTION', async () => {
        const {
            store,
            returnUrl,
            receiveAddress,
            account,
            trade,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        const dateString = new Date().toISOString();
        jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => dateString);

        const mockResponse = {
            status: 'LOADING',
            orderId: 'orderId',
            isDex: true,
        };

        const tradeResponse = { ...trade, ...mockResponse } as ExchangeTrade;

        tradeApi.doExchangeTrade = () => Promise.resolve(tradeResponse);

        const response = await store
            .dispatch(
                exchangeThunks.confirmTradeThunk({
                    returnUrl,
                    receiveAddress,
                    account,
                    trade,
                    nextStep: mockNextStep,
                    triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            )
            .unwrap();

        const { trading } = store.getState().wallet;
        const { exchange } = trading;

        expect(mockTriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(store.getActions().length).toEqual(10);
        expect(exchange.transactionId).toBe(mockResponse.orderId);
        expect(exchange.isLoading).toBeFalsy();
        expect(exchange.selectedQuote).toEqual(exchange.selectedQuote);
        expect(trading.trades[0]).toEqual({
            tradeType: 'exchange',
            date: dateString,
            data: tradeResponse,
            key: mockResponse.orderId,
        });
        expect(exchange.formStep).toEqual('SEND_TRANSACTION');
        expect(!!response).toBeTruthy();
    });

    describe('approvalFlow', () => {
        it('should forward approvalFlow: true to doExchangeTrade', async () => {
            const {
                store,
                returnUrl,
                receiveAddress,
                account,
                trade,
                mockProcessResponseData,
                mockNextStep,
                mockTriggerAnalyticsTradeConfirmation,
            } = getMocks();

            const tradeResponse = {
                ...trade,
                status: 'CONFIRM',
                orderId: 'orderId',
            } as ExchangeTrade;

            const doExchangeTradeSpy = jest.fn().mockResolvedValue(tradeResponse);
            tradeApi.doExchangeTrade = doExchangeTradeSpy;

            await store
                .dispatch(
                    exchangeThunks.confirmTradeThunk({
                        returnUrl,
                        receiveAddress,
                        account,
                        trade,
                        approvalFlow: true,
                        nextStep: mockNextStep,
                        triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                        processResponseData: mockProcessResponseData,
                    }),
                )
                .unwrap();

            expect(doExchangeTradeSpy).toHaveBeenCalledWith(
                expect.objectContaining({ approvalFlow: true }),
                expect.anything(),
            );
        });

        it('should default approvalFlow to false when omitted', async () => {
            const {
                store,
                returnUrl,
                receiveAddress,
                account,
                trade,
                mockProcessResponseData,
                mockNextStep,
                mockTriggerAnalyticsTradeConfirmation,
            } = getMocks();

            const tradeResponse = {
                ...trade,
                status: 'CONFIRM',
                orderId: 'orderId',
            } as ExchangeTrade;

            const doExchangeTradeSpy = jest.fn().mockResolvedValue(tradeResponse);
            tradeApi.doExchangeTrade = doExchangeTradeSpy;

            await store
                .dispatch(
                    exchangeThunks.confirmTradeThunk({
                        returnUrl,
                        receiveAddress,
                        account,
                        trade,
                        nextStep: mockNextStep,
                        triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                        processResponseData: mockProcessResponseData,
                    }),
                )
                .unwrap();

            expect(doExchangeTradeSpy).toHaveBeenCalledWith(
                expect.objectContaining({ approvalFlow: false }),
                expect.anything(),
            );
        });
    });
});
