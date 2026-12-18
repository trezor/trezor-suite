import { combineReducers } from '@reduxjs/toolkit';
import { type BuyTradeResponse } from 'invity-api';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { type ConfirmBuyTradeThunkState } from './confirmBuyTradeThunk';
import { MIN_MAX_QUOTES_OK } from '../../__fixtures__/buyUtils';
import { type TradingBuyState } from '../../reducers/buyReducer';
import { initialState } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import { tradeApi } from '../../tradeApi';
import type { LogErrorThunkProps } from '../common/logErrorThunk';

import { buyThunks } from './index';

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

const account = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

jest.mock('../common/logErrorThunk', () => ({
    logErrorThunk: (props: LogErrorThunkProps) => ({
        type: 'mockedLogErrorThunk',
        payload: props,
    }),
}));

describe('confirmBuyTradeThunk', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    jest.mock('../../tradeApi');

    const getMocks = (initialBuyState?: Partial<TradingBuyState>) => {
        const { store } = createTestCompositionRoot<void, ConfirmBuyTradeThunkState>({
            reducer: combineReducers({
                wallet: combineReducers({
                    trading: tradingReducer,
                }),
            }),
            preloadedState: {
                wallet: {
                    trading: {
                        ...initialState,
                        buy: {
                            ...initialState.buy,
                            selectedQuote: MIN_MAX_QUOTES_OK[1],
                            ...(initialBuyState ?? {}),
                            receiveAccountKey: 'xxx',
                        },
                    },
                },
            },
        }).services;

        const mockProcessResponseData = jest.fn();
        const mocktriggerAnalyticsTradeConfirmation = jest.fn();

        const tradeForm = {
            form: {
                formMethod: 'GET' as const,
                formAction: 'action',
                formTarget: '_blank' as const,
                fields: {
                    key: 'string',
                },
            },
        };

        return {
            store,
            mockProcessResponseData,
            mocktriggerAnalyticsTradeConfirmation,
            tradeForm,
        };
    };

    it('should not trigger any action if selectedQuote is not set', async () => {
        const { store, mockProcessResponseData, mocktriggerAnalyticsTradeConfirmation } = getMocks({
            selectedQuote: undefined,
        });

        await store.dispatch(
            buyThunks.confirmTradeThunk({
                returnUrl: 'returnUrl',
                address: 'address',
                account,
                triggerAnalyticsTradeConfirmation: mocktriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        expect(store.getActions().length).toEqual(2);
        expect(mockProcessResponseData).toHaveBeenCalledTimes(0);
        expect(mocktriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(0);
        expect(store.getState().wallet.trading.buy.isLoading).toBeFalsy();
    });

    describe('should show error toast', () => {
        it('if there is no response', async () => {
            const { store, mockProcessResponseData, mocktriggerAnalyticsTradeConfirmation } =
                getMocks();

            tradeApi.doBuyTrade = () => Promise.resolve(undefined as unknown as BuyTradeResponse);

            await store.dispatch(
                buyThunks.confirmTradeThunk({
                    returnUrl: 'returnUrl',
                    address: 'address',
                    account,
                    triggerAnalyticsTradeConfirmation: mocktriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            );

            const toastAction = store
                .getActions()
                .find(action => action.type === 'mockedLogErrorThunk');

            expect(mocktriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
            expect(toastAction?.payload).toEqual({
                tradingType: 'buy',
                errorMessage: 'No response from the server',
            });
            expect(mockProcessResponseData).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.isLoading).toBeFalsy();
        });

        it('if there is no trade in response', async () => {
            const { store, mockProcessResponseData, mocktriggerAnalyticsTradeConfirmation } =
                getMocks();

            tradeApi.doBuyTrade = () => Promise.resolve({} as BuyTradeResponse);

            await store.dispatch(
                buyThunks.confirmTradeThunk({
                    returnUrl: 'returnUrl',
                    address: 'address',
                    account,
                    triggerAnalyticsTradeConfirmation: mocktriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            );

            const toastAction = store
                .getActions()
                .find(action => action.type === 'mockedLogErrorThunk');

            expect(mocktriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
            expect(toastAction?.payload).toEqual({
                tradingType: 'buy',
                errorMessage: 'No response from the server',
            });
            expect(mockProcessResponseData).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.isLoading).toBeFalsy();
        });

        it('if there is no response trade payment id', async () => {
            const { store, mockProcessResponseData, mocktriggerAnalyticsTradeConfirmation } =
                getMocks();

            tradeApi.doBuyTrade = () =>
                Promise.resolve({
                    trade: {
                        ...MIN_MAX_QUOTES_OK[1],
                        paymentId: undefined,
                    },
                });

            await store.dispatch(
                buyThunks.confirmTradeThunk({
                    returnUrl: 'returnUrl',
                    address: 'address',
                    account,
                    triggerAnalyticsTradeConfirmation: mocktriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            );

            const toastAction = store
                .getActions()
                .find(action => action.type === 'mockedLogErrorThunk');

            expect(mocktriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
            expect(toastAction?.payload).toEqual({
                tradingType: 'buy',
                errorMessage: 'No response from the server',
            });
            expect(mockProcessResponseData).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.isLoading).toBeFalsy();
        });

        it('if there is trade error', async () => {
            const { store, mockProcessResponseData, mocktriggerAnalyticsTradeConfirmation } =
                getMocks();
            const error = 'Error message from API';

            tradeApi.doBuyTrade = () =>
                Promise.resolve({
                    trade: {
                        ...MIN_MAX_QUOTES_OK[1],
                        error,
                    },
                });

            await store.dispatch(
                buyThunks.confirmTradeThunk({
                    returnUrl: 'returnUrl',
                    address: 'address',
                    account,
                    triggerAnalyticsTradeConfirmation: mocktriggerAnalyticsTradeConfirmation,
                    processResponseData: mockProcessResponseData,
                }),
            );

            const toastAction = store
                .getActions()
                .find(action => action.type === 'mockedLogErrorThunk');
            expect(mocktriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
            expect(toastAction?.payload).toEqual({
                tradingType: 'buy',
                errorMessage: error,
            });
            expect(mockProcessResponseData).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.isLoading).toBeFalsy();
        });
    });

    it('sends the receive address extra id to the provider', async () => {
        const { store, mockProcessResponseData, mocktriggerAnalyticsTradeConfirmation } =
            getMocks();
        const doBuyTrade = mock<typeof tradeApi.doBuyTrade>(() =>
            Promise.resolve({ trade: { ...MIN_MAX_QUOTES_OK[1] } }),
        );
        tradeApi.doBuyTrade = doBuyTrade;

        await store.dispatch(
            buyThunks.confirmTradeThunk({
                returnUrl: 'returnUrl',
                address: 'rAddress',
                extraField: '12345',
                account,
                triggerAnalyticsTradeConfirmation: mocktriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        expect(doBuyTrade).toHaveBeenCalledWith({
            trade: expect.objectContaining({
                receiveAddress: 'rAddress',
                receiveAddressExtraId: '12345',
            }),
            returnUrl: 'returnUrl',
        });
    });

    it.each([
        {
            receive: { type: 'account' as const, accountKey: account.key, address: 'internal' },
            expectedKey: account.key,
            expectedTag: undefined,
        },
        {
            receive: { type: 'external' as const, address: 'external', extraField: '12345' },
            expectedKey: undefined,
            expectedTag: '12345',
        },
    ])(
        'uses the submitted $receive.type destination and quote instead of legacy state',
        async ({ receive, expectedKey, expectedTag }) => {
            const { store, mockProcessResponseData, mocktriggerAnalyticsTradeConfirmation } =
                getMocks();
            const doBuyTrade = mock<typeof tradeApi.doBuyTrade>(({ trade }) =>
                Promise.resolve({ trade }),
            );
            tradeApi.doBuyTrade = doBuyTrade;

            await store
                .dispatch(
                    buyThunks.confirmTradeThunk({
                        returnUrl: 'returnUrl',
                        selection: { quote: { paymentId: 'submitted' }, receive },
                        account,
                        triggerAnalyticsTradeConfirmation: mocktriggerAnalyticsTradeConfirmation,
                        processResponseData: mockProcessResponseData,
                    }),
                )
                .unwrap();

            expect(doBuyTrade).toHaveBeenCalledWith({
                trade: {
                    paymentId: 'submitted',
                    receiveAddress: receive.address,
                    receiveAddressExtraId: expectedTag,
                },
                returnUrl: 'returnUrl',
            });
            expect(store.getState().wallet.trading.trades[0]).toMatchObject({
                receiveAccountKey: expectedKey,
                selectedAccountKey: account.key,
            });
        },
    );

    it('should call processResponseData with successful response and save trade', async () => {
        const { store, mockProcessResponseData, mocktriggerAnalyticsTradeConfirmation } =
            getMocks();

        const dateString = new Date().toISOString();
        jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => dateString);

        const getCurrentApiKey = jest
            .spyOn(tradeApi, 'getCurrentApiKey')
            .mockReturnValue('trade-api-key');
        tradeApi.doBuyTrade = () => {
            getCurrentApiKey.mockReturnValue('other-api-key');

            return Promise.resolve({
                trade: {
                    ...MIN_MAX_QUOTES_OK[1],
                },
            });
        };

        await store.dispatch(
            buyThunks.confirmTradeThunk({
                returnUrl: 'returnUrl',
                address: 'address',
                account,
                triggerAnalyticsTradeConfirmation: mocktriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        const { trades } = store.getState().wallet.trading;

        expect(mocktriggerAnalyticsTradeConfirmation).toHaveBeenCalledTimes(1);
        expect(mockProcessResponseData).toHaveBeenCalledTimes(1);
        expect(trades.length).toEqual(1);
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const minMaxQuote: (typeof MIN_MAX_QUOTES_OK)[number] = MIN_MAX_QUOTES_OK[1];
        expect(trades[0]).toEqual({
            tradeType: 'buy',
            date: dateString,
            data: minMaxQuote,
            key: minMaxQuote.paymentId,
            receiveAccountKey: 'xxx',
            selectedAccountKey: account.key,
            apiKey: 'trade-api-key',
        });
        expect(store.getState().wallet.trading.buy.isLoading).toBeFalsy();
    });
});
