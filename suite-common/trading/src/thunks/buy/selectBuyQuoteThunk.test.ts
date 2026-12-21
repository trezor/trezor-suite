import { combineReducers } from '@reduxjs/toolkit';
import {
    type BuyCryptoPaymentMethod,
    type BuyTradeQuoteRequest,
    type BuyTradeResponse,
    type CryptoId,
    type FiatCurrencyCode,
} from 'invity-api';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { type SelectBuyQuoteThunkDeps, type SelectBuyQuoteThunkState } from './selectBuyQuoteThunk';
import { mockBuyQuote, mockTradingQueryClient } from '../../../mocks';
import { MIN_MAX_QUOTES_OK } from '../../__fixtures__/buyUtils';
import { buyFormActions } from '../../forms/buy/buyFormSlice';
import {
    type BuyCatalog,
    getBuyCatalogQueryOptions,
} from '../../queries/catalogs/useBuyCatalogQuery';
import { type TradingBuyState } from '../../reducers/buyReducer';
import { initialState } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import { tradeApi } from '../../tradeApi';
import { type TradingCountryCode } from '../../types';
import type { LogErrorThunkProps } from '../common/logErrorThunk';

import { buyThunks } from './index';

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

jest.mock('../common/logErrorThunk', () => ({
    logErrorThunk: (props: LogErrorThunkProps) => ({
        type: 'mockedLogErrorThunk',
        payload: props,
    }),
}));

describe('selectBuyQuoteThunk', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    jest.mock('../../tradeApi');

    const getDataMocks = () => {
        const quote = MIN_MAX_QUOTES_OK[0];
        if (!quote) throw new Error('Missing test fixture');
        const quoteExchange = quote.exchange as string;
        const tradedCoin = quote.receiveCurrency as CryptoId;
        const fiat = quote.fiatCurrency as FiatCurrencyCode;
        const country = quote.country as TradingCountryCode;
        const cryptoStringAmount = quote.receiveStringAmount as string;

        const buyCatalog: BuyCatalog = {
            buyInfo: {
                country,
                suggestedFiatCurrency: fiat,
                providers: [],
                defaultAmountsOfFiatCurrencies: new Map([['czk', '2500']]),
            },
            providerInfos: {
                [quoteExchange]: {
                    name: quoteExchange,
                    logo: quoteExchange,
                    companyName: quoteExchange,
                    isActive: true,
                    tradedCoins: [tradedCoin],
                    paymentMethods: [quote.paymentMethod as BuyCryptoPaymentMethod],
                    tradedFiatCurrencies: [fiat],
                    supportedCountries: [country],
                    supportedSubdivisions: {},
                },
            },
            supportedFiatCurrencies: new Set([fiat]),
            supportedCryptoCurrencies: new Set([tradedCoin]),
        };

        const quotesRequest: BuyTradeQuoteRequest = {
            country,
            cryptoStringAmount,
            fiatCurrency: fiat,
            fiatStringAmount: undefined,
            receiveCurrency: tradedCoin,
            wantCrypto: false,
        };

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
            quote,
            tradeForm,

            buyCatalog,
            state: {
                quotesRequest,
            },
        };
    };

    const getMocks = (
        initialBuyState?: Partial<TradingBuyState>,
        // `null` leaves the buy catalog unloaded.
        buyCatalog: BuyCatalog | null = getDataMocks().buyCatalog,
    ) => {
        const { store, queryClient } = createTestCompositionRoot<
            SelectBuyQuoteThunkDeps,
            SelectBuyQuoteThunkState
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
                        buy: {
                            ...initialState.buy,
                            ...(initialBuyState ?? {}),
                        },
                    },
                },
            },
            services: () => ({ queryClient: mockTradingQueryClient() }),
        }).services;
        if (buyCatalog) {
            queryClient.setQueryData(getBuyCatalogQueryOptions().queryKey, buyCatalog);
        }

        const mockNextStep = jest.fn();
        const mockLoginRequest = jest.fn();

        return {
            store,
            mockNextStep,
            mockLoginRequest,
        };
    };

    it('should successful select without need of login', async () => {
        const { quote, state } = getDataMocks();
        const { store, mockNextStep, mockLoginRequest } = getMocks(state);

        await store
            .dispatch(
                buyThunks.selectQuoteThunk({
                    quote,
                    returnUrl: 'returnUrl',
                    loginRequest: mockLoginRequest,
                    nextStep: mockNextStep,
                }),
            )
            .unwrap();

        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(store.getState().wallet.trading.buy.selectedQuote).toEqual(quote);
    });

    it('does not also save the quote in legacy state when the form owns the selection', async () => {
        const { quote, state } = getDataMocks();
        const { store, mockNextStep, mockLoginRequest } = getMocks(state);
        const quoteSelected = buyFormActions.quoteSelected({
            quote: mockBuyQuote(),
            receive: { type: 'external', address: 'external' },
            request: state.quotesRequest,
        });

        await store
            .dispatch(
                buyThunks.selectQuoteThunk({
                    quote,
                    returnUrl: 'returnUrl',
                    loginRequest: mockLoginRequest,
                    saveSelectedQuote: () => quoteSelected,
                    nextStep: mockNextStep,
                }),
            )
            .unwrap();

        expect(store.getActions()).toContainEqual(quoteSelected);
        expect(store.getState().wallet.trading.buy.selectedQuote).toBeUndefined();
        expect(mockNextStep).toHaveBeenCalledTimes(1);
    });

    it('selects the quote of the given request when the trading state has none', async () => {
        const { quote, state } = getDataMocks();
        const { store, mockNextStep, mockLoginRequest } = getMocks();

        await store
            .dispatch(
                buyThunks.selectQuoteThunk({
                    quote,
                    quotesRequest: state.quotesRequest,
                    returnUrl: 'returnUrl',
                    loginRequest: mockLoginRequest,
                    nextStep: mockNextStep,
                }),
            )
            .unwrap();

        expect(mockNextStep).toHaveBeenCalledTimes(1);
    });

    describe('should not be possible to save selected quote', () => {
        it('when the buy catalog is not loaded', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep, mockLoginRequest } = getMocks(state, null);

            await store
                .dispatch(
                    buyThunks.selectQuoteThunk({
                        quote,
                        returnUrl: 'returnUrl',
                        loginRequest: mockLoginRequest,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.selectedQuote).toEqual(undefined);
        });

        it('when quotesRequest is undefined', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep, mockLoginRequest } = getMocks({
                ...state,
                quotesRequest: undefined,
            });

            await store
                .dispatch(
                    buyThunks.selectQuoteThunk({
                        quote,
                        returnUrl: 'returnUrl',
                        loginRequest: mockLoginRequest,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.selectedQuote).toEqual(undefined);
        });

        it('when exchange is not found in providerInfos', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep, mockLoginRequest } = getMocks(state);

            await store
                .dispatch(
                    buyThunks.selectQuoteThunk({
                        quote: {
                            ...quote,
                            exchange: 'random',
                        },
                        returnUrl: 'returnUrl',
                        loginRequest: mockLoginRequest,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.selectedQuote).toEqual(undefined);
        });

        it('when quote receiveCurrency is undefined', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep, mockLoginRequest } = getMocks(state);

            await store
                .dispatch(
                    buyThunks.selectQuoteThunk({
                        quote: {
                            ...quote,
                            receiveCurrency: undefined,
                        },
                        returnUrl: 'returnUrl',
                        loginRequest: mockLoginRequest,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.selectedQuote).toEqual(undefined);
        });
    });

    describe('should not successfully select quote in login flow', () => {
        it('when there is a need of login request before continue', async () => {
            const { quote, tradeForm, state } = getDataMocks();
            const { store, mockNextStep, mockLoginRequest } = getMocks(state);

            const buyTradeResponse: BuyTradeResponse = {
                trade: {
                    ...quote,
                    status: 'LOGIN_REQUEST' as const,
                },
                tradeForm,
            };

            tradeApi.doBuyTrade = () => Promise.resolve(buyTradeResponse);

            await store
                .dispatch(
                    buyThunks.selectQuoteThunk({
                        quote: {
                            ...quote,
                            quoteId: undefined,
                        },
                        returnUrl: 'returnUrl',
                        loginRequest: mockLoginRequest,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockLoginRequest).toHaveBeenCalledTimes(1);
            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.selectedQuote).toEqual(undefined);
        });

        it('when login response has not tradeForm', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep, mockLoginRequest } = getMocks(state);

            const buyTradeResponse = {
                trade: {
                    ...quote,
                    status: 'LOGIN_REQUEST' as const,
                },
            };

            tradeApi.doBuyTrade = () => Promise.resolve(buyTradeResponse);

            await store
                .dispatch(
                    buyThunks.selectQuoteThunk({
                        quote: {
                            ...quote,
                            quoteId: undefined,
                        },
                        returnUrl: 'returnUrl',
                        loginRequest: mockLoginRequest,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockLoginRequest).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.selectedQuote).toEqual(undefined);
        });

        it('when login response has incorrect status', async () => {
            const { quote, state, tradeForm } = getDataMocks();
            const { store, mockNextStep, mockLoginRequest } = getMocks(state);

            const buyTradeResponse = {
                trade: {
                    ...quote,
                    status: 'APPROVAL_PENDING' as const,
                },
                tradeForm,
            };

            tradeApi.doBuyTrade = () => Promise.resolve(buyTradeResponse);

            await store
                .dispatch(
                    buyThunks.selectQuoteThunk({
                        quote: {
                            ...quote,
                            quoteId: undefined,
                        },
                        returnUrl: 'returnUrl',
                        loginRequest: mockLoginRequest,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockLoginRequest).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.selectedQuote).toEqual(undefined);
        });

        it('when login response is undefined', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep, mockLoginRequest } = getMocks(state);

            tradeApi.doBuyTrade = () => Promise.resolve(undefined as unknown as BuyTradeResponse);

            await store
                .dispatch(
                    buyThunks.selectQuoteThunk({
                        quote: {
                            ...quote,
                            quoteId: undefined,
                        },
                        returnUrl: 'returnUrl',
                        loginRequest: mockLoginRequest,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            const actionToast = store
                .getActions()
                .find(action => action.type === 'mockedLogErrorThunk');

            expect(mockLoginRequest).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.buy.selectedQuote).toEqual(undefined);
            expect(actionToast?.payload).toEqual({
                errorMessage: 'No response from the server',
                tradingType: 'buy',
            });
        });
    });
});
