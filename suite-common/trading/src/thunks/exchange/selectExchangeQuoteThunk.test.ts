import { combineReducers } from '@reduxjs/toolkit';
import { type CryptoId, type ExchangeTradeQuoteRequest } from 'invity-api';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import {
    type SelectExchangeQuoteThunkDeps,
    type SelectExchangeQuoteThunkState,
} from './selectExchangeQuoteThunk';
import { mockTradingQueryClient } from '../../../mocks';
import { MIN_MAX_QUOTES_OK } from '../../__fixtures__/exchangeUtils';
import { CONTRACT_ADDRESS_FOR_NATIVE_TOKEN } from '../../constants';
import { type TradingExchangeCatalog } from '../../queries/catalogs/useTradingExchangeCatalogQuery';
import { type TradingExchangeState } from '../../reducers/exchangeReducer';
import { type QuoteRefetchingState, initialState } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';

import { exchangeThunks } from './index';

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

const USDT_CRYPTO_ID = 'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId;

describe('selectExchangeQuoteThunk', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    jest.mock('../../tradeApi');

    const getDataMocks = () => {
        const quote = MIN_MAX_QUOTES_OK[0];
        if (!quote) throw new Error('Missing test fixture');
        const quoteExchange = quote.exchange as string;
        const send = quote.send as CryptoId;
        const receive = quote.receive as CryptoId;

        const exchangeCatalog: TradingExchangeCatalog = {
            buyCryptoIds: new Set([send]),
            sellCryptoIds: new Set([receive]),

            providerInfos: {
                [quoteExchange]: {
                    name: quoteExchange,
                    companyName: quoteExchange,
                    logo: quoteExchange,
                    isActive: true,
                    isFixedRate: false,
                    isDex: false,
                    buyTickers: [send],
                    sellTickers: [receive],
                    supportUrl: 'https://support.exchange.io',
                    kycPolicyType: 'KYC-yesrefund',
                    addressFormats: {
                        BCH: 'legacy',
                    },
                    statusUrl: 'https://exchange.io/exchange/txs/{{orderId}}',
                    kycUrl: 'https://exchange.io/faq#kyc',
                    kycPolicy:
                        'KYC requested in exceptional cases. KYC may be required for refunds. 🤝',
                    isRefundRequired: false,
                },
            },
        };

        const quotesRequest: ExchangeTradeQuoteRequest = {
            send,
            receive,
            sendStringAmount: quote.sendStringAmount,
            dex: 'enable',
        };

        return {
            quote,
            exchangeCatalog,
            state: {
                quotesRequest,
            },
        };
    };

    const getMocks = (
        initialExchangeState?: Partial<TradingExchangeState>,
        refetchQuotesOverride?: Partial<QuoteRefetchingState>,
        // `null` leaves the exchange catalog unloaded.
        exchangeCatalog: TradingExchangeCatalog | null = getDataMocks().exchangeCatalog,
    ) => {
        const { store } = createTestCompositionRoot<
            SelectExchangeQuoteThunkDeps,
            SelectExchangeQuoteThunkState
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
                            ...(initialExchangeState ?? {}),
                        },
                        refetchQuotes: {
                            ...initialState.quoteRefetchingState,
                            ...refetchQuotesOverride,
                        },
                    },
                },
            },
            services: () => ({
                queryClient: mockTradingQueryClient({
                    exchangeCatalog: exchangeCatalog ?? undefined,
                }),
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
        const { store, mockNextStep } = getMocks(state, { status: 'running' });

        await store
            .dispatch(
                exchangeThunks.selectQuoteThunk({
                    quote,
                    nextStep: mockNextStep,
                }),
            )
            .unwrap();

        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(store.getState().wallet.trading.quoteRefetchingState.status).toBe('stopped');
        expect(store.getState().wallet.trading.exchange.selectedQuote).toEqual(quote);
    });

    it('should save DEX quote when status is CONFIRM', async () => {
        const { quote, state } = getDataMocks();
        const dexQuote = { ...quote, isDex: true, status: 'CONFIRM' as const };
        const { store, mockNextStep } = getMocks(state, { status: 'running' });

        await store
            .dispatch(
                exchangeThunks.selectQuoteThunk({
                    quote: dexQuote,
                    nextStep: mockNextStep,
                }),
            )
            .unwrap();

        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(store.getState().wallet.trading.exchange.selectedQuote).toEqual(dexQuote);
    });

    it('should save DEX quote when status is SIGN_DATA', async () => {
        const { quote, state } = getDataMocks();
        const dexQuote = { ...quote, isDex: true, status: 'SIGN_DATA' as const };
        const { store, mockNextStep } = getMocks(state, { status: 'running' });

        await store
            .dispatch(
                exchangeThunks.selectQuoteThunk({
                    quote: dexQuote,
                    nextStep: mockNextStep,
                }),
            )
            .unwrap();

        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(store.getState().wallet.trading.exchange.selectedQuote).toEqual(dexQuote);
    });

    it('should not save an ERC-20 DEX quote with other statuses but still call nextStep', async () => {
        const { quote, state } = getDataMocks();
        const dexQuote = {
            ...quote,
            isDex: true,
            send: USDT_CRYPTO_ID,
            status: 'APPROVAL_REQ' as const,
        };
        const { store, mockNextStep } = getMocks(state, { status: 'running' });

        await store
            .dispatch(
                exchangeThunks.selectQuoteThunk({
                    quote: dexQuote,
                    nextStep: mockNextStep,
                }),
            )
            .unwrap();

        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(store.getState().wallet.trading.exchange.selectedQuote).toBeUndefined();
    });

    it('should save DEX quote when sending EVM native coin (no approval) before CONFIRM', async () => {
        const { quote, state } = getDataMocks();
        const nativeEthSend = `ethereum--${CONTRACT_ADDRESS_FOR_NATIVE_TOKEN}` as CryptoId;
        const dexQuote = {
            ...quote,
            isDex: true,
            send: nativeEthSend,
            status: undefined,
        };
        const { store, mockNextStep } = getMocks(state, { status: 'running' });

        await store
            .dispatch(
                exchangeThunks.selectQuoteThunk({
                    quote: dexQuote,
                    nextStep: mockNextStep,
                }),
            )
            .unwrap();

        expect(mockNextStep).toHaveBeenCalledTimes(1);
        expect(store.getState().wallet.trading.exchange.selectedQuote).toEqual(dexQuote);
    });

    describe('should not be possible to save selected quote', () => {
        it('when the exchange catalog is not loaded', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep } = getMocks(state, undefined, null);

            await store
                .dispatch(
                    exchangeThunks.selectQuoteThunk({
                        quote,
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.exchange.selectedQuote).toEqual(undefined);
        });

        it('when quote send is undefined', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep } = getMocks(state);

            await store
                .dispatch(
                    exchangeThunks.selectQuoteThunk({
                        quote: {
                            ...quote,
                            send: undefined,
                        },
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.exchange.selectedQuote).toEqual(undefined);
        });

        it('when quote receive is undefined', async () => {
            const { quote, state } = getDataMocks();
            const { store, mockNextStep } = getMocks(state);

            await store
                .dispatch(
                    exchangeThunks.selectQuoteThunk({
                        quote: {
                            ...quote,
                            receive: undefined,
                        },
                        nextStep: mockNextStep,
                    }),
                )
                .unwrap();

            expect(mockNextStep).toHaveBeenCalledTimes(0);
            expect(store.getState().wallet.trading.exchange.selectedQuote).toEqual(undefined);
        });
    });
});
