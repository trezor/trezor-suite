import { combineReducers } from '@reduxjs/toolkit';
import { type CryptoId, type SellFiatTrade } from 'invity-api';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork, toNetworkSymbolNonTestnet } from '@suite-common/wallet-config';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { convertAmountUnitsToSubunits } from '@suite-common/wallet-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import {
    type HandleSellRequestThunkDeps,
    type HandleSellRequestThunkState,
} from './handleSellRequestThunk';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '../../../mocks';
import {
    type QuoteRefetchingState,
    REFETCH_QUOTES_MAX_COUNT,
    initialState,
} from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import { tradeApi } from '../../tradeApi';
import {
    type HandleSellRequestThunkProps,
    type MinimalSellFormProps,
    type TradingAssetSellOption,
    type TradingSellFormProps,
} from '../../types';
import { sellUtilsFixtures } from '../../utils/sell/__fixtures__/sellUtils';

import { sellThunks } from './index';

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});
const btcSymbol = toNetworkSymbolNonTestnet('btc');

describe('handleSellRequestThunk', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    jest.mock('../../tradeApi');

    const getMocks = (refetchQuotesOverride?: Partial<QuoteRefetchingState>) => {
        const { store } = createTestCompositionRoot<
            HandleSellRequestThunkDeps,
            HandleSellRequestThunkState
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
                        quoteRefetchingState: {
                            ...initialState.quoteRefetchingState,
                            ...refetchQuotesOverride,
                        },
                    },
                },
            },
            services: () => ({
                queryClient: mockTradingQueryClient({
                    infoCatalog: mockTradingInfoCatalog({
                        coins: {
                            bitcoin: {
                                symbol: 'btc',
                                name: 'Bitcoin',
                                coingeckoId: 'bitcoin',
                                services: {
                                    buy: false,
                                    sell: true,
                                    exchange: false,
                                },
                            },
                        },
                    }),
                }),
            }),
        }).services;

        const mockComposeRequestCallback = jest.fn();

        const formValues: TradingSellFormProps = {
            outputs: [
                {
                    type: 'payment',
                    address: 'address',
                    amount: '0.0015',
                    fiat: '50',
                    currency: { value: 'usd', label: 'USD' },
                    token: null,
                    label: '',
                },
            ],
            countrySelect: {
                value: 'CZ' as const,
                codeAlpha3: 'CZE',
                flag: '🇨🇿',
                name: 'Czechia',
                label: '🇨🇿 Czechia',
                shortLabel: '🇨🇿 CZE',
            },
            sendCryptoSelect: {
                id: 'bitcoin' as CryptoId,
                isNativeToken: true,
                name: 'Bitcoin',
                coingeckoId: 'bitcoin',
                contractAddress: null,
                symbol: btcSymbol,
                displaySymbol: 'BTC',
                networkName: 'Bitcoin',
                networkSymbol: btcSymbol,
                accountKey: mockAccountKey({ descriptor: 'descriptor123', symbol: btcSymbol }),
            } satisfies TradingAssetSellOption,
            amountInCrypto: true,
            feePerUnit: '',
            feeLimit: '',
            options: ['broadcast'],
            bitcoinLocktimeBlockHeight: '',
            bitcoinLocktimeDatetime: '',
            ethereumNonce: '',
            transactionData: '',
            destinationTag: '',
            isCoinControlEnabled: false,
            hasCoinControlBeenOpened: false,
            utxoSorting: 'newestFirst',
            selectedUtxos: [],
        };

        const input: HandleSellRequestThunkProps = {
            formValues,
            network: getNetwork(btcSymbol),
            shouldSendInSats: false,
            composeRequestCallback: mockComposeRequestCallback,
        };

        return {
            input,
            store,
        };
    };

    it('should successfully request sell quotes and save them', async () => {
        const { input, store } = getMocks();
        const mockQuotes = [...sellUtilsFixtures.MIN_MAX_QUOTES_OK];

        tradeApi.getSellQuotes = () => Promise.resolve(mockQuotes);

        const quotesResponse = await store.dispatch(sellThunks.handleRequestThunk(input)).unwrap();

        const state = store.getState().wallet.trading;

        expect(state.sell.amountLimits).toBeUndefined();
        expect(state.sell.quotes.length).toEqual(1);
        expect(quotesResponse?.length).toEqual(1);
        expect(state.sell.quotesRequest).toEqual({
            amountInCrypto: true,
            cryptoCurrency: 'bitcoin',
            fiatCurrency: 'USD',
            country: 'CZ',
            cryptoStringAmount: '0.0015',
            fiatStringAmount: '50',
            flows: ['BANK_ACCOUNT', 'PAYMENT_GATE'],
        });
        expect(input.composeRequestCallback).toHaveBeenCalledTimes(1);
        expect(state.sell.isLoading).toBe(false);
        expect(state.quoteRefetchingState.status).toBe('running');
        expect(state.quoteRefetchingState.lastFetchTimestamp).toBeGreaterThan(0);
    });

    it('should successfully request sell quotes and save them with shouldSendInSats', async () => {
        const { input, store } = getMocks();
        const mockQuotes = sellUtilsFixtures.MIN_MAX_QUOTES_OK.map(quote => ({
            ...quote,
            orderId: undefined,
        }));

        tradeApi.getSellQuotes = () => Promise.resolve(mockQuotes);

        const quotesResponse = await store
            .dispatch(
                sellThunks.handleRequestThunk({
                    ...input,
                    formValues: {
                        ...input.formValues,
                        outputs: input.formValues.outputs.map(output => ({
                            ...output,
                            amount: convertAmountUnitsToSubunits(output.amount!, 8),
                        })),
                    },
                    shouldSendInSats: true,
                }),
            )
            .unwrap();

        const state = store.getState().wallet.trading;

        expect(state.sell.amountLimits).toBeUndefined();
        expect(state.sell.quotes.length).toEqual(1);
        expect(quotesResponse?.length).toEqual(1);
        expect(state.sell.quotesRequest).toEqual({
            amountInCrypto: true,
            cryptoCurrency: 'bitcoin',
            fiatCurrency: 'USD',
            country: 'CZ',
            cryptoStringAmount: '0.0015',
            fiatStringAmount: '50',
            flows: ['BANK_ACCOUNT', 'PAYMENT_GATE'],
        });
        expect(input.composeRequestCallback).toHaveBeenCalledTimes(1);
        expect(state.sell.isLoading).toBe(false);
    });

    it('should successfully request sell quotes and save them when there is not currency in coins', async () => {
        const { input, store } = getMocks();
        const mockQuotes = sellUtilsFixtures.MIN_MAX_QUOTES_OK.map(quote => ({
            ...quote,
            cryptoCurrency: 'ethereum',
            orderId: undefined,
        })) as SellFiatTrade[];

        tradeApi.getSellQuotes = () => Promise.resolve(mockQuotes);

        const quotesResponse = await store
            .dispatch(
                sellThunks.handleRequestThunk({
                    ...input,
                    formValues: {
                        ...input.formValues,
                        outputs: input.formValues.outputs.map(output => ({
                            ...output,
                        })),
                        sendCryptoSelect: {
                            ...input.formValues.sendCryptoSelect,
                            id: 'ethereum' as CryptoId,
                        },
                    } satisfies MinimalSellFormProps,
                }),
            )
            .unwrap();

        const state = store.getState().wallet.trading;

        expect(state.sell.amountLimits).toBeUndefined();
        expect(state.sell.quotes.length).toEqual(1);
        expect(quotesResponse?.length).toEqual(1);
        expect(state.sell.quotesRequest).toEqual({
            amountInCrypto: true,
            cryptoCurrency: 'ethereum',
            fiatCurrency: 'USD',
            country: 'CZ',
            cryptoStringAmount: '0.0015',
            fiatStringAmount: '50',
            flows: ['BANK_ACCOUNT', 'PAYMENT_GATE'],
        });
        expect(input.composeRequestCallback).toHaveBeenCalledTimes(1);
        expect(state.sell.isLoading).toBe(false);
    });

    it('should request sell quotes and include subdivision when country has subdivisions and subdivision is selected', async () => {
        const { input, store } = getMocks();
        const mockQuotes = sellUtilsFixtures.MIN_MAX_QUOTES_OK.map(quote => ({
            ...quote,
            orderId: undefined,
        }));

        tradeApi.getSellQuotes = () => Promise.resolve(mockQuotes);

        const quotesResponse = await store
            .dispatch(
                sellThunks.handleRequestThunk({
                    ...input,
                    formValues: {
                        ...input.formValues,
                        countrySelect: {
                            value: 'US' as const,
                            codeAlpha3: 'USA',
                            flag: '🇺🇸',
                            name: 'United States of America',
                            label: '🇺🇸 United States',
                            shortLabel: '🇺🇸 USA',
                        },
                        countrySubdivisionSelect: {
                            value: 'CA',
                            label: 'California',
                            name: 'California',
                        },
                    },
                }),
            )
            .unwrap();

        const state = store.getState().wallet.trading;

        expect(state.sell.quotes.length).toEqual(1);
        expect(quotesResponse?.length).toEqual(1);
        expect(state.sell.quotesRequest).toEqual({
            amountInCrypto: true,
            cryptoCurrency: 'bitcoin',
            fiatCurrency: 'USD',
            country: 'US',
            subdivision: 'CA',
            cryptoStringAmount: '0.0015',
            fiatStringAmount: '50',
            flows: ['BANK_ACCOUNT', 'PAYMENT_GATE'],
        });
        expect(state.sell.isLoading).toBe(false);
    });

    it('should not save quotes when country has subdivisions but no subdivision is selected', async () => {
        const { input, store } = getMocks();
        const incorrectData = {
            ...input,
            formValues: {
                ...input.formValues,
                countrySelect: {
                    value: 'US' as const,
                    codeAlpha3: 'USA',
                    flag: '🇺🇸',
                    name: 'United States of America',
                    label: '🇺🇸 United States',
                    shortLabel: '🇺🇸 USA',
                },
                countrySubdivisionSelect: undefined,
            },
        };

        jest.spyOn(tradeApi, 'getSellQuotes');

        const promise = store.dispatch(sellThunks.handleRequestThunk(incorrectData));
        await promise;

        const state = store.getState().wallet.trading;

        expect(tradeApi.getSellQuotes).not.toHaveBeenCalled();
        expect(state.sell.quotesRequest).toBeUndefined();
        expect(state.sell.quotes.length).toEqual(0);
        expect(state.sell.isLoading).toBe(false);
        await expect(() => promise.unwrap()).rejects.toEqual('Invalid request data');
    });

    it('should not save quotes when request is aborted', async () => {
        const { input, store } = getMocks();

        tradeApi.getSellQuotes = () => Promise.resolve([]);

        const promise = store.dispatch(sellThunks.handleRequestThunk(input));

        promise.abort();

        await promise;

        const state = store.getState().wallet.trading;

        expect(state.sell.quotes.length).toEqual(0);
        expect(state.sell.quotesRequest).toBeUndefined();
        expect(state.sell.isLoading).toBe(false);
        expect(state.quoteRefetchingState.status).toBe('stopped');
        expect(state.quoteRefetchingState.lastFetchTimestamp).toBeUndefined();
    });

    it('should not save quotes when output fiat amount and output amount are incorrect at the same time', async () => {
        const { input, store } = getMocks();
        const incorrectData = {
            ...input,
            formValues: {
                ...input.formValues,
                outputs: input.formValues.outputs.map(output => ({
                    ...output,
                    fiat: undefined as unknown as string,
                    amount: undefined as unknown as string,
                })),
            },
        };

        jest.spyOn(tradeApi, 'getSellQuotes');

        const promise = store.dispatch(sellThunks.handleRequestThunk(incorrectData));
        await promise;

        const state = store.getState().wallet.trading;

        expect(tradeApi.getSellQuotes).not.toHaveBeenCalled();
        expect(state.sell.quotesRequest).toBeUndefined();
        expect(state.sell.quotes.length).toEqual(0);
        expect(state.sell.isLoading).toBe(false);
        await expect(() => promise.unwrap()).rejects.toEqual('Invalid request data');
    });

    it('should not proceed when requestData is null', async () => {
        const { input, store } = getMocks();

        const { outputs } = input.formValues;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstOutput: (typeof outputs)[number] = outputs[0];
        const modifiedInput = {
            ...input,
            formValues: {
                ...input.formValues,
                outputs: [
                    {
                        ...firstOutput,
                        amount: undefined as unknown as string,
                        fiat: undefined as unknown as string,
                    },
                ],
            },
        };

        const promise = store.dispatch(sellThunks.handleRequestThunk(modifiedInput));
        await promise;

        const state = store.getState().wallet.trading;

        expect(state.sell.quotes.length).toEqual(0);
        expect(state.sell.quotesRequest).toBeUndefined();
        expect(state.sell.isLoading).toBe(false);
        await expect(() => promise.unwrap()).rejects.toEqual('Invalid request data');
    });

    it('should not save quotes when empty array is returned from the response', async () => {
        const { input, store } = getMocks();

        tradeApi.getSellQuotes = () => Promise.resolve([]);

        const quotesResponse = await store.dispatch(sellThunks.handleRequestThunk(input)).unwrap();

        const state = store.getState().wallet.trading;

        expect(state.sell.quotes.length).toEqual(0);
        expect(state.sell.quotesRequest).toBeDefined();
        expect(state.sell.isLoading).toBe(false);
        expect(quotesResponse).toEqual([]);
        expect(state.quoteRefetchingState.status).toBe('stopped');
        expect(state.quoteRefetchingState.lastFetchTimestamp).toBeUndefined();
    });

    it('should save quotes but not call composeRequestCallback when setMaxOutputId is defined', async () => {
        const { input, store } = getMocks();
        const mockQuotes = sellUtilsFixtures.MIN_MAX_QUOTES_OK.map(quote => ({
            ...quote,
            orderId: undefined,
        }));

        tradeApi.getSellQuotes = () => Promise.resolve(mockQuotes);

        const modifiedInput = {
            ...input,
            formValues: {
                ...input.formValues,
                setMaxOutputId: 0,
            },
        };

        const quotesResponse = await store
            .dispatch(sellThunks.handleRequestThunk(modifiedInput))
            .unwrap();

        const state = store.getState().wallet.trading;

        expect(state.sell.quotes.length).toEqual(1);
        expect(quotesResponse?.length).toEqual(1);
        expect(input.composeRequestCallback).toHaveBeenCalledTimes(0);
        expect(state.sell.isLoading).toBe(false);
    });

    it('should set refetch timestamp and decrement remaining refetches on success when refetch is running', async () => {
        const { input, store } = getMocks({ status: 'running' });
        const mockQuotes = sellUtilsFixtures.MIN_MAX_QUOTES_OK.map(quote => ({ ...quote }));
        const beforeTimestamp = Date.now();

        tradeApi.getSellQuotes = () => Promise.resolve(mockQuotes);

        await store.dispatch(sellThunks.handleRequestThunk(input)).unwrap();

        const { quoteRefetchingState: refetchQuotes } = store.getState().wallet.trading;

        expect(refetchQuotes.status).toBe('running');
        expect(refetchQuotes.lastFetchTimestamp).toBeGreaterThanOrEqual(beforeTimestamp);
        expect(refetchQuotes.remainingRefetches).toBe(REFETCH_QUOTES_MAX_COUNT - 1);
    });

    it('should stop refetch when last remaining refetch is consumed on success', async () => {
        const { input, store } = getMocks({ status: 'running', remainingRefetches: 1 });
        const mockQuotes = sellUtilsFixtures.MIN_MAX_QUOTES_OK.map(quote => ({ ...quote }));

        tradeApi.getSellQuotes = () => Promise.resolve(mockQuotes);

        await store.dispatch(sellThunks.handleRequestThunk(input)).unwrap();

        const { quoteRefetchingState: refetchQuotes } = store.getState().wallet.trading;

        expect(refetchQuotes.status).toBe('stopped');
        expect(refetchQuotes.remainingRefetches).toBe(0);
        expect(refetchQuotes.lastFetchTimestamp).toBeDefined();
    });

    it('should reset refetch state when request data is invalid while refetch is running', async () => {
        const { input, store } = getMocks({
            status: 'running',
            remainingRefetches: 10,
            lastFetchTimestamp: Date.now(),
        });

        const promise = store.dispatch(
            sellThunks.handleRequestThunk({
                ...input,
                formValues: {
                    ...input.formValues,
                    outputs: input.formValues.outputs.map(output => ({
                        ...output,
                        fiat: undefined as unknown as string,
                        amount: undefined as unknown as string,
                    })),
                },
            }),
        );
        await promise;

        const { quoteRefetchingState: refetchQuotes } = store.getState().wallet.trading;

        expect(refetchQuotes.status).toBe('stopped');
        expect(refetchQuotes.remainingRefetches).toBe(REFETCH_QUOTES_MAX_COUNT);
        expect(refetchQuotes.lastFetchTimestamp).toBeUndefined();
    });
});
