import { combineReducers } from '@reduxjs/toolkit';
import { type CoinInfo, type Coins, type CryptoId, type ExchangeTradeSigned } from 'invity-api';

import { type DeviceReducerState, deviceInitialState } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { initialWalletSettingsState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import TrezorConnect, { type Address, type PROTO } from '@trezor/connect';
import { validatePath } from '@trezor/connect-common';
import { type GeneralPrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { createThunk } from '@trezor/redux-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import {
    type CreatePaymentRequestsThunkDeps,
    type CreatePaymentRequestsThunkState,
    createPaymentRequestsThunk,
} from './createPaymentRequestsThunk';
import { getNonceThunk } from './getNonce';
import { getPurchaseAddressThunk } from './getPurchaseAddress';
import { getRefundAddressThunk } from './getRefundAddress';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '../../../mocks';
import { type TradingExchangeCatalog } from '../../queries/catalogs/useTradingExchangeCatalogQuery';
import { type TradingSellCatalog } from '../../queries/catalogs/useTradingSellCatalogQuery';
import { initialState } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import { tradeApi } from '../../tradeApi';
import { type TradingError } from '../../types';

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

// Mock internal thunks - this is the key change from the previous approach
jest.mock('./getNonce', () => ({
    getNonceThunk: jest.fn(),
}));

jest.mock('./getRefundAddress', () => ({
    getRefundAddressThunk: jest.fn(),
}));

jest.mock('./getPurchaseAddress', () => ({
    getPurchaseAddressThunk: jest.fn(),
}));

jest.mock('../../utils/signature/signatureUtils', () => {
    const originalModule = jest.requireActual('../../utils/signature/signatureUtils');

    return {
        __esModule: true,
        ...originalModule,
        tradingGetCoinSlip44: jest.fn(),
    };
});

// Mock tradeApi
jest.mock('../../tradeApi', () => ({
    tradeApi: {
        getSignedTrade: jest.fn(),
    },
}));

jest.mock('@trezor/connect', () => ({
    ...jest.requireActual('@trezor/connect'),
    getAddress: jest.fn(),
}));

describe('createPaymentRequestsThunk', () => {
    const mockAccount: Account = {
        deviceState: 'device-state@device-id:123',
        index: 0,
        path: "m/44'/0'/0'",
        descriptor: 'xpub123',
        key: 'account-key',
        accountType: 'normal',
        symbol: 'btc',
        empty: false,
        visible: true,
        balance: '1000000',
        availableBalance: '1000000',
        formattedBalance: '0.01',
        tokens: [],
        addresses: {
            change: [],
            used: [],
            unused: [],
        },
        utxo: [],
        history: {
            total: 0,
            tokens: 0,
            unconfirmed: 0,
            transactions: undefined,
        },
        misc: {},
        page: {
            index: 1,
            size: 25,
            total: 1,
        },
        marker: undefined,
        backendType: 'blockbook',
        networkType: 'bitcoin',
    } as any;

    const mockComposedTransaction: GeneralPrecomposedTransaction = {
        type: 'final',
        totalSpent: '100000',
        fee: '1000',
        feePerByte: '10',
        bytes: 250,
        outputs: [
            {
                address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
                amount: '50000',
                script_type: 'PAYTOADDRESS',
            },
            {
                address_n: [44 | 0x80000000, 0 | 0x80000000, 0 | 0x80000000, 1, 0],
                amount: '49000',
                script_type: 'PAYTOADDRESS',
            },
        ],
    } as any;

    const mockExchangeCatalog: TradingExchangeCatalog = {
        providerInfos: {
            changelly: {
                name: 'changelly',
                companyName: 'Changelly',
                logo: 'changelly-logo.png',
                isActive: true,
                isFixedRate: false,
                isDex: false,
                buyTickers: [],
                sellTickers: [],
                addressFormats: {},
                statusUrl: 'https://test.io/exchange/txs/{{orderId}}',
                kycUrl: 'https://test.io/faq#kyc',
                supportUrl: 'https://support.test.io',
                kycPolicy: 'KYC is required',
                kycPolicyType: 'KYC-required',
            },
        },
        buyCryptoIds: new Set(),
        sellCryptoIds: new Set(),
    };

    const mockSellQuote = {
        paymentId: 'sell-payment-123',
        cryptoCurrency: 'bitcoin' as CryptoId,
        fiatCurrency: 'USD',
        cryptoStringAmount: '0.001',
        fiatStringAmount: '50',
        exchange: 'coinbase',
        refundAddress: 'refundAddress',
    };

    const mockSellCatalog = {
        providerInfos: {
            coinbase: {
                companyName: 'Coinbase',
                logo: 'coinbase-logo.png',
                isActive: true,
                tradedCoins: [],
                tradedFiatCurrencies: [],
                supportedCountries: [],
                flow: 'DEFAULT' as const,
            },
        },
        supportedCryptoCurrencies: new Set(),
        supportedFiatCurrencies: new Set(),
        country: 'CZ',
    } as unknown as TradingSellCatalog;

    const mockSignedSellTrade = {
        ...mockSellQuote,
        refundAddress: '1RefundAddress789',
        tradeSignature: 'sell-signature123',
    };

    const mockNonce = 'test-nonce-123';
    const mockMac = 'test-mac-456';
    const mockCoin = (symbol: string): CoinInfo => ({
        symbol,
        name: symbol,
        coingeckoId: symbol.toLowerCase(),
        services: { buy: true, sell: true, exchange: true },
    });
    const mockSellCoins: Coins = { bitcoin: mockCoin('BTC') };

    beforeEach(() => {
        jest.clearAllMocks();

        (getNonceThunk as unknown as jest.Mock).mockImplementation(
            createThunk(getNonceThunk.typePrefix, (_, { fulfillWithValue }) =>
                fulfillWithValue(mockNonce),
            ),
        );

        (getRefundAddressThunk as unknown as jest.Mock).mockImplementation(
            createThunk(getRefundAddressThunk.typePrefix, (_, { fulfillWithValue }) =>
                fulfillWithValue({
                    mac: mockMac,
                    path: "m/44'/0'/0'",
                }),
            ),
        );

        (getPurchaseAddressThunk as unknown as jest.Mock).mockImplementation(
            createThunk(getPurchaseAddressThunk.typePrefix, (_, { fulfillWithValue }) =>
                fulfillWithValue({
                    mac: mockMac,
                    path: "m/84'/2'/0'",
                }),
            ),
        );

        (TrezorConnect.getAddress as jest.Mock).mockResolvedValue({
            success: true,
            payload: { address: '1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2' } as Address,
        });
    });

    const createMockStore = (preloadedState = {}, coins: Coins = { litecoin: mockCoin('LTC') }) =>
        createTestCompositionRoot<CreatePaymentRequestsThunkDeps, CreatePaymentRequestsThunkState>({
            reducer: combineReducers({
                device: (): DeviceReducerState => ({
                    ...deviceInitialState,
                    selectedDevice: { path: 'device-path', instance: 0 } as unknown as TrezorDevice,
                }),
                wallet: combineReducers({
                    accounts: () => [mockAccount],
                    settings: () => initialWalletSettingsState,
                    trading: tradingReducer,
                }),
            }),
            preloadedState: {
                wallet: {
                    accounts: [mockAccount],
                    trading: {
                        ...initialState,
                        ...preloadedState,
                    },
                },
            },
            services: () => ({
                queryClient: mockTradingQueryClient({
                    infoCatalog: mockTradingInfoCatalog({ coins }),
                    sellCatalog: mockSellCatalog,
                    exchangeCatalog: mockExchangeCatalog,
                }),
            }),
        }).services.store;

    describe('exchange flow', () => {
        const mockExchangeQuote = {
            orderId: 'exchange-order-123',
            send: 'bitcoin' as CryptoId,
            receive: 'litecoin' as CryptoId,
            sendStringAmount: '0.001',
            receiveStringAmount: '0.05',
            exchange: 'changelly',
            receiveAddress: '1ReceiveAddress123',
            refundAddress: '1RefundAddress456',
        };

        const mockSignedExchangeTrade: ExchangeTradeSigned = {
            ...mockExchangeQuote,
            receiveAddress: '1ReceiveAddress123',
            refundAddress: '1RefundAddress456',
            tradeSignature: 'signature123',
        };

        const mockPaymentRequest: PROTO.PaymentRequest = {
            recipient_name: 'Changelly',
            amount: '100000', // decimal subunits (satoshis), encoded to LE bytes by @trezor/connect
            nonce: mockNonce,
            signature: 'signature123',
            memos: [
                {
                    coin_purchase_memo: {
                        address: '1ReceiveAddress123',
                        amount: '0.05 LTC',
                        coin_type: 2,
                        mac: 'test-mac-456',
                        address_n: validatePath("m/84'/2'/0'"),
                    },
                },
                {
                    refund_memo: {
                        address: '1RefundAddress456',
                        mac: mockMac,
                        address_n: validatePath("m/44'/0'/0'"),
                    },
                },
            ],
        };

        it('should successfully create payment request for exchange', async () => {
            tradeApi.getSignedTrade = () => Promise.resolve(mockSignedExchangeTrade as any);

            const store = createMockStore({
                exchange: {
                    selectedQuote: mockExchangeQuote,
                    receiveAccountKey: mockAccount.key,
                    receiveAddress: mockExchangeQuote.receiveAddress,
                },
            });

            // Execute thunk
            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'exchange',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockExchangeQuote.sendStringAmount,
                }),
            );

            // Verify success
            expect(result.type).toBe(createPaymentRequestsThunk.fulfilled.type);
            expect(result.payload).toEqual([mockPaymentRequest]);
        });

        it('signs the exchange trade with the API key it was saved with', async () => {
            tradeApi.getSignedTrade = jest.fn().mockResolvedValue(mockSignedExchangeTrade);
            const tradeApiKey = 'trade-api-key';

            const store = createMockStore({
                exchange: {
                    selectedQuote: mockExchangeQuote,
                    receiveAccountKey: mockAccount.key,
                    receiveAddress: mockExchangeQuote.receiveAddress,
                },
                trades: [
                    {
                        tradeType: 'exchange',
                        date: '2026-11-04',
                        key: mockExchangeQuote.orderId,
                        data: mockExchangeQuote,
                        sendAccountKey: mockAccount.key,
                        apiKey: tradeApiKey,
                    },
                ],
            });

            await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'exchange',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockExchangeQuote.sendStringAmount,
                }),
            );

            expect(tradeApi.getSignedTrade).toHaveBeenCalledWith(
                expect.objectContaining({ type: 'exchange', id: mockExchangeQuote.orderId }),
                tradeApiKey,
            );
        });

        it('should reject when exchange quote is missing orderId', async () => {
            const store = createMockStore({
                exchange: {
                    selectedQuote: { ...mockExchangeQuote, orderId: undefined },
                    receiveAccountKey: mockAccount.key,
                    receiveAddress: mockExchangeQuote.receiveAddress,
                },
            });

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'exchange',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockExchangeQuote.sendStringAmount,
                }),
            );

            expect(result.type).toBe(createPaymentRequestsThunk.rejected.type);
            expect(result.payload).toEqual({
                type: 'sign-tx-error',
                code: 'payment-requests-failed',
            });
        });

        it('should reject when receive account is missing', async () => {
            const store = createMockStore({
                exchange: {
                    selectedQuote: mockExchangeQuote,
                    receiveAccountKey: undefined, // missing
                },
            });

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'exchange',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockExchangeQuote.sendStringAmount,
                }),
            );

            expect(result.type).toBe(createPaymentRequestsThunk.rejected.type);
            expect(result.payload).toEqual({
                type: 'sign-tx-error',
                code: 'payment-requests-failed',
            });
        });

        it('should reject when signed trade is not retrieved', async () => {
            tradeApi.getSignedTrade = () => Promise.resolve(null as any);

            const store = createMockStore({
                exchange: {
                    selectedQuote: mockExchangeQuote,
                    receiveAccountKey: mockAccount.key,
                    receiveAddress: mockExchangeQuote.receiveAddress,
                },
            });

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'exchange',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockExchangeQuote.sendStringAmount,
                }),
            );

            expect(result.type).toBe(createPaymentRequestsThunk.rejected.type);
            expect(result.payload).toEqual({
                type: 'sign-tx-error',
                code: 'payment-requests-failed',
            });
        });

        it('should reject when payment request creation errors', async () => {
            tradeApi.getSignedTrade = () =>
                Promise.resolve({
                    mockExchangeQuote,
                    receiveAddress: undefined, // should be filled
                } as any);

            const store = createMockStore({
                exchange: {
                    selectedQuote: {
                        ...mockExchangeQuote,
                    },
                    receiveAccountKey: mockAccount.key,
                    receiveAddress: mockExchangeQuote.receiveAddress,
                },
            });

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'exchange',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockExchangeQuote.sendStringAmount,
                }),
            );

            expect(result.type).toBe(createPaymentRequestsThunk.rejected.type);
            expect(result.payload).toEqual({
                type: 'sign-tx-error',
                code: 'payment-requests-failed',
            });
        });
    });

    describe('sell flow', () => {
        const mockSellPaymentRequest: PROTO.PaymentRequest = {
            recipient_name: 'Coinbase',
            amount: '100000', // decimal subunits (satoshis), encoded to LE bytes by @trezor/connect
            nonce: mockNonce,
            signature: 'sell-signature123',
            memos: [
                {
                    text_memo: {
                        text: 'Selling 0.001 BTC for 50 USD',
                    },
                },
                {
                    refund_memo: {
                        address: '1RefundAddress789',
                        mac: mockMac,
                        address_n: validatePath("m/44'/0'/0'"),
                    },
                },
            ],
        };

        it('should successfully create payment request for sell', async () => {
            // Setup mocks
            tradeApi.getSignedTrade = () => Promise.resolve(mockSignedSellTrade as any);

            const store = createMockStore(
                {
                    sell: {
                        selectedQuote: mockSellQuote,
                    },
                },
                mockSellCoins,
            );

            // Execute thunk
            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'sell',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockSellQuote.cryptoStringAmount,
                }),
            );

            // Verify success
            expect(result.type).toBe(createPaymentRequestsThunk.fulfilled.type);
            expect(result.payload).toEqual([mockSellPaymentRequest]);
        });

        it('signs the whole-balance amount in the memo text', async () => {
            tradeApi.getSignedTrade = jest.fn().mockResolvedValue(mockSignedSellTrade);

            const tradeApiKey = 'trade-api-key';
            const store = createMockStore(
                {
                    sell: {
                        selectedQuote: { ...mockSellQuote, orderId: 'sell-order-123' },
                    },
                    trades: [
                        {
                            tradeType: 'sell',
                            date: '2026-10-30',
                            key: 'sell-order-123',
                            data: mockSellQuote,
                            sendAccountKey: mockAccount.key,
                            apiKey: tradeApiKey,
                        },
                    ],
                },
                mockSellCoins,
            );

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'sell',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: '0.00099',
                }),
            );

            expect(result.type).toBe(createPaymentRequestsThunk.fulfilled.type);
            expect(tradeApi.getSignedTrade).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'sell',
                    memoText: 'Selling 0.00099 BTC for 50 USD',
                }),
                tradeApiKey,
            );
            expect(result.payload).toEqual([
                expect.objectContaining({
                    memos: [
                        { text_memo: { text: 'Selling 0.00099 BTC for 50 USD' } },
                        expect.anything(),
                    ],
                }),
            ]);
        });

        it('rejects when the sold asset has no display symbol', async () => {
            tradeApi.getSignedTrade = jest.fn();

            const store = createMockStore({
                sell: {
                    selectedQuote: mockSellQuote,
                },
            });

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'sell',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockSellQuote.cryptoStringAmount,
                }),
            );

            expect(result.type).toBe(createPaymentRequestsThunk.rejected.type);
            expect(result.payload).toEqual({
                type: 'sign-tx-error',
                code: 'payment-requests-failed',
            });
            expect(tradeApi.getSignedTrade).not.toHaveBeenCalled();
        });

        it('should reject when sell quote is missing paymentId', async () => {
            const store = createMockStore({
                sell: {
                    selectedQuote: { ...mockSellQuote, paymentId: undefined },
                },
            });

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'sell',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockSellQuote.cryptoStringAmount,
                }),
            );

            expect(result.type).toBe(createPaymentRequestsThunk.rejected.type);
            expect(result.payload).toEqual({
                type: 'sign-tx-error',
                code: 'payment-requests-failed',
            });
        });

        it('should reject when sell payment request creation errors', async () => {
            tradeApi.getSignedTrade = () =>
                Promise.resolve({
                    ...mockSignedSellTrade,
                    refundAddress: undefined,
                } as any);

            const store = createMockStore(
                {
                    sell: {
                        selectedQuote: mockSellQuote,
                    },
                },
                mockSellCoins,
            );

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'sell',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockSellQuote.cryptoStringAmount,
                }),
            );

            expect(result.type).toBe(createPaymentRequestsThunk.rejected.type);
            expect(result.payload).toEqual({
                type: 'sign-tx-error',
                code: 'payment-requests-failed',
            });
        });
    });

    describe('composed transaction validation', () => {
        it('should reject when composed transaction has no outputs property', async () => {
            const invalidTransaction = {
                type: 'final' as const,
                totalSpent: '100000',
                fee: '1000',
                // Missing outputs property
            };

            const store = createMockStore();

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'exchange',
                    account: mockAccount,
                    composedLevels: invalidTransaction as any,
                    formattedMaxAmount: mockSellQuote.cryptoStringAmount,
                }),
            );

            expect(result.type).toBe(createPaymentRequestsThunk.rejected.type);
            expect(result.payload).toEqual({
                type: 'sign-tx-error',
                code: 'payment-requests-failed',
            });
        });
    });

    describe('address resolution', () => {
        it('should process only direct address outputs when no address_n outputs exist', async () => {
            const transactionWithOnlyDirectOutputs: GeneralPrecomposedTransaction = {
                type: 'final',
                totalSpent: '100000',
                fee: '1000',
                feePerByte: '10',
                bytes: 250,
                outputs: [
                    {
                        address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
                        amount: '50000',
                        script_type: 'PAYTOADDRESS',
                    },
                    {
                        address: '1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2',
                        amount: '49000',
                        script_type: 'PAYTOADDRESS',
                    },
                ],
            } as any;

            tradeApi.getSignedTrade = () => Promise.resolve(mockSignedSellTrade as any);

            const store = createMockStore(
                {
                    sell: {
                        selectedQuote: mockSellQuote,
                    },
                },
                mockSellCoins,
            );

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'sell',
                    account: mockAccount,
                    composedLevels: transactionWithOnlyDirectOutputs,
                    formattedMaxAmount: mockSellQuote.cryptoStringAmount,
                }),
            );

            expect(result.type).toBe(createPaymentRequestsThunk.fulfilled.type);
        });
    });

    describe('error handling', () => {
        const dispatchSellPaymentRequests = () =>
            createMockStore().dispatch(
                createPaymentRequestsThunk({
                    type: 'sell',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: undefined,
                }),
            );

        it('keeps the trading error of a rejected sub-thunk', async () => {
            const nonceError: TradingError = {
                type: 'sign-tx-error',
                code: 'nonce-failed',
                cause: { source: 'connect', code: 'Device_Disconnected', message: 'Disconnected' },
            };
            (getNonceThunk as unknown as jest.Mock).mockImplementation(
                createThunk(getNonceThunk.typePrefix, (_, { rejectWithValue }) =>
                    rejectWithValue(nonceError),
                ),
            );

            const result = await dispatchSellPaymentRequests();

            expect(result.type).toBe(createPaymentRequestsThunk.rejected.type);
            expect(result.payload).toEqual(nonceError);
        });

        it('keeps the message of a throwing sub-thunk as an unexpected cause', async () => {
            (getRefundAddressThunk as unknown as jest.Mock).mockImplementation(
                createThunk(getRefundAddressThunk.typePrefix, () => {
                    throw new Error('Address check crashed');
                }),
            );

            const result = await dispatchSellPaymentRequests();

            expect(result.type).toBe(createPaymentRequestsThunk.rejected.type);
            expect(result.payload).toEqual({
                type: 'sign-tx-error',
                code: 'payment-requests-failed',
                cause: { source: 'unexpected', message: 'Address check crashed' },
            });
        });

        it('should handle tradeApi.getSignedTrade rejection', async () => {
            tradeApi.getSignedTrade = () => Promise.reject('API request errored');

            const mockExchangeQuote = {
                orderId: 'exchange-order-123',
                send: 'bitcoin' as CryptoId,
                receive: 'litecoin' as CryptoId,
                sendStringAmount: '0.001',
                receiveStringAmount: '0.05',
                exchange: 'changelly',
            };

            const store = createMockStore({
                exchange: {
                    selectedQuote: mockExchangeQuote,
                },
            });

            const result = await store.dispatch(
                createPaymentRequestsThunk({
                    type: 'exchange',
                    account: mockAccount,
                    composedLevels: mockComposedTransaction,
                    formattedMaxAmount: mockSellQuote.cryptoStringAmount,
                }),
            );

            expect(result.meta.requestStatus).toBe('rejected');
        });
    });
});
