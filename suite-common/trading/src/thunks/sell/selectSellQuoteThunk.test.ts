import { combineReducers } from '@reduxjs/toolkit';
import { type CryptoId, type FiatCurrencyCode, type SellFiatTradeQuoteRequest } from 'invity-api';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import {
    type SelectSellQuoteThunkDeps,
    type SelectSellQuoteThunkState,
} from './selectSellQuoteThunk';
import { mockTradingQueryClient } from '../../../mocks';
import { type TradingSellCatalog } from '../../queries/catalogs/useTradingSellCatalogQuery';
import { type TradingSellState } from '../../reducers/sellReducer';
import { initialState } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import { sellUtilsFixtures } from '../../utils/sell/__fixtures__/sellUtils';

import { sellThunks } from './index';

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

describe('selectSellQuoteThunk', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    jest.mock('../../tradeApi');

    const getDataMocks = () => {
        const quote = sellUtilsFixtures.MIN_MAX_QUOTES_LOW[0];
        if (!quote) throw new Error('Missing test fixture');
        const quoteExchange = quote.exchange as string;
        const cryptoCurrency = quote.cryptoCurrency as CryptoId;
        const fiatCurrency = quote.fiatCurrency as string;

        const sellCatalog: TradingSellCatalog = {
            supportedCryptoCurrencies: new Set([cryptoCurrency]),
            supportedFiatCurrencies: new Set([fiatCurrency as FiatCurrencyCode]),

            providerInfos: {
                [quoteExchange]: {
                    name: quoteExchange,
                    companyName: quoteExchange,
                    logo: quoteExchange,
                    isActive: true,
                    statusUrl: 'https://test.io/sell/txs/{{orderId}}',
                    supportUrl: 'https://support.test.io',
                    tradedCoins: ['bitcoin' as CryptoId],
                    tradedFiatCurrencies: ['CZK', 'USD'],
                    type: 'Fiat',
                    supportedCountries: ['CZ'],
                    flow: 'BANK_ACCOUNT',
                    supportedSubdivisions: {},
                },
            },
            country: 'CZ',
        };

        const quotesRequest: SellFiatTradeQuoteRequest = {
            fiatCurrency,
            cryptoCurrency,
            cryptoStringAmount: quote.cryptoStringAmount,
            amountInCrypto: false,
        };

        return {
            quote,
            sellCatalog,
            state: {
                quotesRequest,
            },
        };
    };

    const getMocks = (
        initialSellState?: Partial<TradingSellState>,
        // `null` leaves the sell catalog unloaded.
        sellCatalog: TradingSellCatalog | null = getDataMocks().sellCatalog,
    ) => {
        const { store } = createTestCompositionRoot<
            SelectSellQuoteThunkDeps,
            SelectSellQuoteThunkState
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
                        sell: {
                            ...initialState.sell,
                            ...(initialSellState ?? {}),
                        },
                    },
                },
            },
            services: () => ({
                queryClient: mockTradingQueryClient({ sellCatalog: sellCatalog ?? undefined }),
            }),
        }).services;

        const mockNextStep = jest.fn();

        return {
            store,
            mockNextStep,
        };
    };

    it('should successfully select quote', async () => {
        const { quote, state } = getDataMocks();
        const { store, mockNextStep } = getMocks(state);

        await store
            .dispatch(
                sellThunks.selectQuoteThunk({
                    quote,
                    nextStep: mockNextStep,
                }),
            )
            .unwrap();

        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(store.getState().wallet.trading.sell.selectedQuote).toEqual(quote);
    });

    describe('should not be possible to save selected quote', () => {
        it('when the sell catalog is not loaded', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep } = getMocks(state, null);

            await store
                .dispatch(
                    sellThunks.selectQuoteThunk({
                        quote,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.sell.selectedQuote).toEqual(undefined);
        });

        it('when quote exchange is undefined', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep } = getMocks({
                ...state,
                quotesRequest: undefined,
            });

            await store
                .dispatch(
                    sellThunks.selectQuoteThunk({
                        quote: {
                            ...quote,
                            exchange: undefined,
                        },
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.sell.selectedQuote).toEqual(undefined);
        });

        it('when quoteRequest is undefined', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep } = getMocks({
                ...state,
                quotesRequest: undefined,
            });

            await store
                .dispatch(
                    sellThunks.selectQuoteThunk({
                        quote,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.sell.selectedQuote).toEqual(undefined);
        });

        it('when quote cryptoCurrency is undefined', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep } = getMocks(state);

            await store
                .dispatch(
                    sellThunks.selectQuoteThunk({
                        quote: {
                            ...quote,
                            cryptoCurrency: undefined,
                        },
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.sell.selectedQuote).toEqual(undefined);
        });
    });
});
