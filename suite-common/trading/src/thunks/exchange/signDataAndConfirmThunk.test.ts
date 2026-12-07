import { combineReducers } from '@reduxjs/toolkit';
import { type CryptoId } from 'invity-api';

import { type TrezorDevice } from '@suite-common/suite-types';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import TrezorConnect from '@trezor/connect';
import { createThunk } from '@trezor/redux-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import {
    type SignDataAndConfirmThunkDeps,
    type SignDataAndConfirmThunkState,
} from './signDataAndConfirmThunk';
import { MIN_MAX_QUOTES_OK } from '../../__fixtures__/exchangeUtils';
import { accountEth } from '../../__fixtures__/utils';
import { type TradingExchangeState } from '../../reducers/exchangeReducer';
import { initialState } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import { tradeApi } from '../../tradeApi';
import type { LogErrorThunkProps } from '../common/logErrorThunk';

import { exchangeThunks } from './index';

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

jest.mock('../common/logErrorThunk', () => ({
    logErrorThunk: (props: LogErrorThunkProps) => ({
        type: 'mockedLogErrorThunk',
        payload: props,
    }),
}));

describe('signDataAndConfirmThunk', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    jest.mock('../../tradeApi');

    tradeApi.setServersEnvironment = () => {};

    const getMocks = (initialExchangeState?: Partial<TradingExchangeState>) => {
        const quoteNotTyped = MIN_MAX_QUOTES_OK[0];
        if (!quoteNotTyped) throw new Error('Missing test fixture');
        const quote = {
            ...quoteNotTyped,
            send: quoteNotTyped.send as CryptoId,
            receive: quoteNotTyped.receive as CryptoId,
            receiveAddress: 'receiveAddress',
            orderId: 'orderId',
        };
        const { store } = createTestCompositionRoot<
            SignDataAndConfirmThunkDeps,
            SignDataAndConfirmThunkState
        >({
            services: () => ({
                networks: {
                    addressValidator: {
                        getAddressType: jest.fn(),
                        isAddressValid: jest.fn(),
                        autocorrectAddress: jest.fn(),
                    },
                },
            }),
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
                            ...(initialExchangeState ?? {}),
                            selectedQuote: {
                                ...quote,
                                ...(initialExchangeState?.selectedQuote ?? {}),
                            },
                        },
                    },
                },
            },
        }).services;

        const mockProcessResponseData = jest.fn();
        const mockTriggerAnalyticsTradeConfirmation = jest.fn();
        const mockNextStep = jest.fn();

        const account = accountEth as Account;
        const device = {} as TrezorDevice;

        return {
            store,
            returnUrl: 'returnUrl',
            account,
            device,
            mockProcessResponseData,
            mockTriggerAnalyticsTradeConfirmation,
            mockNextStep,
        };
    };

    it('should return error notification when signData in selectedQuote is not filled', async () => {
        const {
            store,
            returnUrl,
            device,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks();

        await store.dispatch(
            exchangeThunks.signDataAndConfirmThunk({
                account,
                returnUrl,
                device,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        const actionToast = store
            .getActions()
            .find(action => action.type === 'mockedLogErrorThunk');

        expect(store.getActions().length).toEqual(3);
        expect(actionToast?.payload).toEqual({
            tradingType: 'exchange',
            errorMessage: 'Cannot sign, missing data',
        });
    });

    it('should return error notification when signData type is not eip712-typed-data', async () => {
        const {
            store,
            returnUrl,
            device,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks({
            selectedQuote: {
                signData: {
                    type: 'eip2014',
                    data: {},
                } as any,
            },
        });

        await store.dispatch(
            exchangeThunks.signDataAndConfirmThunk({
                account,
                returnUrl,
                device,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        const actionToast = store
            .getActions()
            .find(action => action.type === 'mockedLogErrorThunk');

        expect(store.getActions().length).toEqual(3);
        expect(actionToast?.payload).toEqual({
            tradingType: 'exchange',
            errorMessage: 'Cannot sign data, unsupported network',
        });
    });

    it('should return error notification when account networkType is not ethereum', async () => {
        const {
            store,
            returnUrl,
            device,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks({
            selectedQuote: {
                signData: {
                    type: 'eip712-typed-data',
                    data: {},
                },
            },
        });

        await store.dispatch(
            exchangeThunks.signDataAndConfirmThunk({
                account: {
                    ...account,
                    networkType: 'bitcoin',
                } as Account,
                returnUrl,
                device,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        const actionToast = store
            .getActions()
            .find(action => action.type === 'mockedLogErrorThunk');

        expect(store.getActions().length).toEqual(3);
        expect(actionToast?.payload).toEqual({
            tradingType: 'exchange',
            errorMessage: 'Cannot sign data, unsupported network',
        });
    });

    it('should return error notification when ethereum signing is not successful', async () => {
        const {
            store,
            returnUrl,
            device,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks({
            selectedQuote: {
                signData: {
                    type: 'eip712-typed-data',
                    data: {},
                },
            },
        });

        TrezorConnect.ethereumSignTypedData = jest.fn().mockResolvedValue({
            success: false,
            error: {
                message: 'Data is not correct',
            },
        });

        await store.dispatch(
            exchangeThunks.signDataAndConfirmThunk({
                account,
                returnUrl,
                device,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        const { trading } = store.getState().wallet;
        const actionToast = store
            .getActions()
            .find(action => action.type === 'mockedLogErrorThunk');

        expect(store.getActions().length).toEqual(4);
        expect(trading.modalAccountKey).toEqual(account.key);
        expect(actionToast?.payload).toEqual({
            tradingType: 'exchange',
            errorMessage: 'Data is not correct',
            toastType: 'sign-message-error',
        });
    });

    it('should reject with a silent error when signing is cancelled', async () => {
        const {
            store,
            returnUrl,
            device,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks({
            selectedQuote: {
                signData: {
                    type: 'eip712-typed-data',
                    data: {},
                },
            },
        });

        TrezorConnect.ethereumSignTypedData = jest.fn().mockResolvedValue({
            success: false,
            error: { code: 'Failure_ActionCancelled', message: 'Cancelled' },
        });

        const result = await store.dispatch(
            exchangeThunks.signDataAndConfirmThunk({
                account,
                returnUrl,
                device,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        expect(result.payload).toMatchObject({ type: 'sign-cancelled' });
    });

    it('should not continue to confirmation and saving trade when there is not receive address in selected quote', async () => {
        const {
            store,
            returnUrl,
            device,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks({
            selectedQuote: {
                signData: {
                    type: 'eip712-typed-data',
                    data: {},
                },
                receiveAddress: undefined,
            },
        });

        TrezorConnect.ethereumSignTypedData = jest.fn().mockResolvedValue({
            success: true,
            payload: {
                signature: 'signature',
            },
        });

        (exchangeThunks.confirmTradeThunk as unknown as jest.Mock) = jest
            .fn()
            .mockImplementation(createThunk('@trading-exchange/thunk/confirmTrade', () => false));

        await store.dispatch(
            exchangeThunks.signDataAndConfirmThunk({
                account,
                returnUrl,
                device,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        const { trading } = store.getState().wallet;

        expect(store.getActions().length).toEqual(3);
        expect(trading.modalAccountKey).toEqual(account.key);
        expect(trading.trades).toEqual([]);
        expect(exchangeThunks.confirmTradeThunk).not.toHaveBeenCalled();
    });

    it('should successfully go to the confirmation', async () => {
        const {
            store,
            returnUrl,
            device,
            account,
            mockProcessResponseData,
            mockNextStep,
            mockTriggerAnalyticsTradeConfirmation,
        } = getMocks({
            selectedQuote: {
                signData: {
                    type: 'eip712-typed-data',
                    data: {},
                },
            },
        });

        TrezorConnect.ethereumSignTypedData = jest.fn().mockResolvedValue({
            success: true,
            payload: {
                signature: 'signature',
            },
        });

        const dateString = new Date().toISOString();
        jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => dateString);

        await store.dispatch(
            exchangeThunks.signDataAndConfirmThunk({
                account,
                returnUrl,
                device,
                nextStep: mockNextStep,
                triggerAnalyticsTradeConfirmation: mockTriggerAnalyticsTradeConfirmation,
                processResponseData: mockProcessResponseData,
            }),
        );

        const { trading } = store.getState().wallet;
        const { selectedQuote } = trading.exchange;
        const trade = {
            ...selectedQuote,
            signature: 'signature',
            status: 'SIGN_DATA' as const,
        };

        (exchangeThunks.confirmTradeThunk as unknown as jest.Mock) = jest
            .fn()
            .mockImplementation(createThunk('@trading-exchange/thunk/confirmTrade', () => true));

        expect(store.getActions().length).toEqual(6);
        expect(trading.modalAccountKey).toEqual(account.key);
        expect(trading.trades[0]).toEqual({
            tradeType: 'exchange',
            date: dateString,
            data: trade,
            key: trade.orderId,
        });
    });
});
