import {
    type BuyTrade,
    type Coins,
    type CryptoId,
    type ExchangeTrade,
    type FiatCurrenciesProps,
    type FiatCurrencyCode,
    type Platforms,
    type SellFiatTrade,
} from 'invity-api';

import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';
import { type NetworksRootState } from '@suite-common/networks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type NetworkSymbol, asNetworkSymbol, getTxExplorerUrl } from '@suite-common/wallet-config';
import {
    explorerInitialState,
    initialWalletSettingsState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import {
    type Account,
    type AccountKey,
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@suite-common/wallet-types';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { buildApprovalTransactionData } from '@suite-common/wallet-utils';
import { type Features, type StaticSessionId } from '@trezor/connect';

import {
    type TradingFormAccountRootState,
    type TradingRootStateWithDeviceAndAccounts,
    type TradingTxRootState,
    bestBuyQuotePerPaymentMethodProjection,
    bestSellQuotePerPaymentMethodProjection,
    selectDeviceHasTradingTrades,
    selectDeviceTradingTradesOrderedByDate,
    selectGroupedExchangeQuotes,
    selectGroupedTradingExchangeQuotes,
    selectHasTradingBuyProviders,
    selectIsSlip24Active,
    selectIsSlip24EnabledByMessageSystem,
    selectIsTradingBuyAvailableForNetworkSymbol,
    selectIsTradingBuyFullyLoaded,
    selectIsTradingExchangeFullyLoaded,
    selectIsTradingNetworkFeeMissing,
    selectIsTradingSellFullyLoaded,
    selectIsTradingSlip24Enabled,
    selectTradedAccountKeys,
    selectTradingAccountAccordingActiveSection,
    selectTradingAccountKeyByOrderId,
    selectTradingAccountKeyByTradeType,
    selectTradingActiveSection,
    selectTradingBuy,
    selectTradingBuyAmountLimits,
    selectTradingBuyFormValues,
    selectTradingBuyInfo,
    selectTradingBuyIsLoading,
    selectTradingBuyLastErrorMessage,
    selectTradingBuyOfferQuotes,
    selectTradingBuyPaymentMethods,
    selectTradingBuyProviders,
    selectTradingBuyQuotes,
    selectTradingBuyQuotesByPaymentMethod,
    selectTradingBuyQuotesPerPaymentMethod,
    selectTradingBuyQuotesRequest,
    selectTradingBuyReceiveAccount,
    selectTradingBuySelectedQuote,
    selectTradingBuySupportedCryptoIds,
    selectTradingCoinInfoByCryptoId,
    selectTradingCoinSymbolByCryptoId,
    selectTradingComposedTransactionInfo,
    selectTradingDisplayComposedFee,
    selectTradingExchange,
    selectTradingExchangeActiveTrade,
    selectTradingExchangeAllowance,
    selectTradingExchangeAmountLimits,
    selectTradingExchangeBuyCryptoIds,
    selectTradingExchangeCexQuotes,
    selectTradingExchangeDexQuoteApprovalPrefetchLoadingByQuoteId,
    selectTradingExchangeDexQuotes,
    selectTradingExchangeFormStep,
    selectTradingExchangeFormValues,
    selectTradingExchangeInfo,
    selectTradingExchangeIsFromRedirect,
    selectTradingExchangeIsLoading,
    selectTradingExchangeLastErrorMessage,
    selectTradingExchangeProviders,
    selectTradingExchangeQuoteToEstimate,
    selectTradingExchangeQuotes,
    selectTradingExchangeQuotesRequest,
    selectTradingExchangeSelectedQuote,
    selectTradingExchangeSelectedQuoteAllowance,
    selectTradingExchangeSelectedQuoteIsDex,
    selectTradingExchangeSelectedQuoteSwapSlippage,
    selectTradingExchangeSellCryptoIds,
    selectTradingFormAccount,
    selectTradingFormCryptoId,
    selectTradingIsSlip24Allowed,
    selectTradingIsSlip24SellAllowed,
    selectTradingLastErrorMessageByTradeType,
    selectTradingModalAccountKey,
    selectTradingPaymentMethodsByType,
    selectTradingPlatformByCryptoId,
    selectTradingPrefilledFromAccount,
    selectTradingProviderByNameAndTradeType,
    selectTradingProviderMetadata,
    selectTradingProvidersByTradeType,
    selectTradingQuotesByType,
    selectTradingQuotesPerPaymentMethodByType,
    selectTradingSelectedPaymentMethodByType,
    selectTradingSelectedQuoteByFormValues,
    selectTradingSellAccountKey,
    selectTradingSellActiveTrade,
    selectTradingSellAmountLimits,
    selectTradingSellFormStep,
    selectTradingSellFormValues,
    selectTradingSellInfo,
    selectTradingSellIsFromRedirect,
    selectTradingSellLastErrorMessage,
    selectTradingSellOfferQuotes,
    selectTradingSellPaymentMethods,
    selectTradingSellProviders,
    selectTradingSellQuotes,
    selectTradingSellQuotesByPaymentMethod,
    selectTradingSellQuotesPerPaymentMethod,
    selectTradingSellQuotesRequest,
    selectTradingSellSelectedQuote,
    selectTradingSellSupportedCryptoIds,
    selectTradingSupportedFiatCurrenciesByTradeType,
    selectTradingSupportedSymbols,
    selectTradingSymbolAndContractAddressByCryptoId,
    selectTradingTradeByOrderId,
    selectTradingTrades,
    selectTradingTxAccountKey,
    selectTradingTxExplorerUrl,
    selectTradingTxPayoutTrade,
    selectValidTradingBuyQuotes,
    selectValidTradingSellQuotes,
} from './tradingSelectors';
import coins from '../__fixtures__/coins.json';
import platforms from '../__fixtures__/platforms.json';
import { tradeApiFixtures } from '../__fixtures__/tradeApi';
import { accountBtc, accountEth } from '../__fixtures__/utils';
import {
    TRADING_EXCHANGE_DEFAULT_SEND_CRYPTO_ID,
    TRADING_EXCHANGE_FORM_CEX,
    TRADING_EXCHANGE_FORM_DEX,
    TRADING_SLIP24_SUPPORTED_NETWORK_TYPES,
} from '../constants';
import { getProviderMetadataFixture } from '../reducers/__fixtures__/providerMetadata';
import { type BuyInfo, type TradingBuyState } from '../reducers/buyReducer';
import { type ExchangeInfo, exchangeInitialState } from '../reducers/exchangeReducer';
import { type SellInfo, sellInitialState } from '../reducers/sellReducer';
import { type TradingRootState, initialState } from '../reducers/tradingCommonReducer';
import type { TradingTransactionExchange, TradingTransactionSell, TradingType } from '../types';

const supportedCoins: readonly NetworkSymbol[] = [
    asNetworkSymbol('btc'),
    asNetworkSymbol('eth'),
    asNetworkSymbol('base'),
];

describe('tradingSelectors', () => {
    let state: TradingRootStateWithDeviceAndAccounts & NetworksRootState;

    const getBuyState = () =>
        ({
            ...initialState.buy,
            tradingAccountKey: accountBtc.key,
            quotesRequest: {
                wantCrypto: true,
                fiatCurrency: 'fiatCurrency',
                paymentMethod: 'eps',
                receiveCurrency: 'bitcoin' as CryptoId,
            },
            selectedQuote: {
                paymentMethod: 'eps',
            },
            buyInfo: {
                buyInfo: {
                    country: 'CZ',
                    providers: tradeApiFixtures.buyList,
                    defaultAmountsOfFiatCurrencies: { usd: 150, eur: 100 } as FiatCurrenciesProps,
                    suggestedFiatCurrency: 'CZK',
                },
                supportedCryptoCurrencies: [
                    'eos',
                    'bitcoin',
                    'bitcoin', // seems that there can be duplicated values
                    'ethereum',
                    'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                    'base--0x0000000000000000000000000000000000000000',
                    'ethereum--0xWithoutObjectInCoinsInfo', // there are values not presented in info.coins map
                ] as CryptoId[],
                providerInfos: { test: tradeApiFixtures.buyList[0] },
                supportedFiatCurrencies: ['usd', 'eur', 'czk'],
            },
            quotes: [
                {
                    fiatStringAmount: '10',
                    fiatCurrency: 'EUR',
                    receiveCurrency: 'bitcoin',
                    receiveStringAmount: '0.0005',
                    rate: 20000,
                    paymentMethod: 'eps',
                    quoteId: 'quoteId1',
                    orderId: 'orderId1',
                    exchange: 'topper',
                },
                {
                    fiatStringAmount: '10',
                    fiatCurrency: 'EUR',
                    receiveCurrency: 'bitcoin',
                    receiveStringAmount: '0.001',
                    rate: 10000,
                    paymentMethod: 'eps',
                    quoteId: 'quoteId2',
                    orderId: 'orderId2',
                    exchange: 'banxa',
                },
                {
                    fiatStringAmount: '10',
                    fiatCurrency: 'EUR',
                    receiveCurrency: 'bitcoin',
                    receiveStringAmount: '0.002',
                    rate: 5000,
                    paymentMethod: 'cred',
                    quoteId: 'quoteId1',
                    orderId: 'orderId3',
                    exchange: 'invity',
                },
            ] as BuyTrade[],
        }) as TradingBuyState;

    const getSellState = () => ({
        ...initialState.sell,
        sellInfo: {
            providerInfos: { test: tradeApiFixtures.sellList[0] },
            supportedFiatCurrencies: ['usd', 'eur', 'czk'],
            supportedCryptoCurrencies: [
                'eos',
                'bitcoin',
                'bitcoin', // seems that there can be duplicated values
                'ethereum',
                'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                'base--0x0000000000000000000000000000000000000000',
                'ethereum--0xWithoutObjectInCoinsInfo', // there are values not presented in info.coins map
            ] as CryptoId[],
            country: 'CZ',
        },
        quotes: [
            {
                amountInCrypto: false,
                country: 'CZ',
                cryptoCurrency: 'ethereum',
                cryptoStringAmount: '0.02539600',
                exchange: 'banxa-sell',
                fiatCurrency: 'USD',
                fiatStringAmount: '100.00',
                maxCrypto: 5.83997533,
                maxFiat: 25000,
                minCrypto: 0.01167995,
                minFiat: 50,
                orderId: '05a031d0-2c7a-4e7f-9001-67cec1253fae',
                partnerData2: '6107',
                paymentId: '7b9d5f99-5612-4fc3-98ab-ace3dad87e28',
                paymentMethod: 'bankTransfer',
                paymentMethodName: 'Bank Transfer',
                rate: 3937.6279729091198,
                tags: ['wantFiat'],
            },
            {
                amountInCrypto: false,
                country: 'CZ',
                cryptoCurrency: 'ethereum',
                cryptoStringAmount: '0.0233',
                exchange: 'moonpay-sell',
                fiatCurrency: 'USD',
                fiatStringAmount: '90.17',
                maxCrypto: 30000,
                maxFiat: 30000,
                minCrypto: 0.0011,
                minFiat: 20,
                orderId: 'b7bafcc9-700b-4a42-a0b1-48aabda25545',
                paymentId: '2dc5bf90-ce56-4305-8583-06418c5248c5',
                paymentMethod: 'creditCard',
                paymentMethodName: 'Credit Card',
                rate: 3869.9570815450643,
                tags: ['wantFiat'],
            },
        ] as SellFiatTrade[],
    });

    const getExchangeState = () => ({
        ...initialState.exchange,
        exchangeInfo: {
            providerInfos: { test: tradeApiFixtures.buyList[0] },
            buyCryptoIds: ['bitcoin'] as CryptoId[],
            sellCryptoIds: [
                'eos',
                'bitcoin',
                'bitcoin', // seems that there can be duplicated values
                'ethereum',
                'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                'base--0x0000000000000000000000000000000000000000',
                'ethereum--0xWithoutObjectInCoinsInfo', // there are values not presented in info.coins map
            ] as CryptoId[],
        },
    });

    const getState = () =>
        ({
            wallet: {
                trading: {
                    ...initialState,
                    buy: getBuyState(),
                    info: {
                        coins: coins as Coins,
                        platforms: platforms as Platforms,
                    },
                    exchange: {
                        ...exchangeInitialState,
                        ...getExchangeState(),
                        tradingAccountKey: accountEth.key,
                    },
                    sell: {
                        ...sellInitialState,
                        ...getSellState(),
                        tradingAccountKey: accountBtc.key,
                    },
                    trades: [
                        {
                            tradeType: 'buy',
                            data: { orderId: 'orderId1' },
                            date: '2024-03-01T10:00:00Z',
                            selectedAccountKey: accountEth.key,
                        },
                        {
                            tradeType: 'buy',
                            data: { orderId: 'orderId2' },
                            date: '2024-03-02T10:00:00Z',
                            selectedAccountKey: accountEth.key,
                        },
                        {
                            tradeType: 'buy',
                            data: { orderId: 'orderId3' },
                            date: '2024-03-03T10:00:00Z',
                            selectedAccountKey: accountEth.key,
                        },
                        {
                            tradeType: 'exchange',
                            data: { orderId: 'orderId4' },
                            date: '2024-03-04T10:00:00Z',
                            sendAccountKey: accountEth.key,
                            receiveAccountKey: accountBtc.key,
                        },
                        {
                            tradeType: 'exchange',
                            data: { orderId: 'orderId5' },
                            sendAccountKey: accountEth.key,
                            receiveAccountKey: accountBtc.key,
                        },
                    ],
                    composedTransactionInfo: {
                        composed: {
                            feePerByte: '1',
                        },
                        selectedFee: 'normal',
                    },
                    modalAccountKey: 'modalAccountKey',
                    prefilledFromAccount: {
                        cryptoId: 'bitcoin' as CryptoId,
                        descriptor: 'btc-desc',
                    },
                    activeSection: 'sell',
                },
                selectedAccount: {
                    account: accountBtc,
                    status: 'loaded',
                    network: undefined,
                    discovery: undefined,
                    params: undefined,
                },
                accounts: [accountEth, accountBtc],
            },
            suite: {
                settings: {
                    addressDisplayType: 'original',
                    debug: { tradeServerEnvironment: undefined },
                },
            },
            device: {
                selectedDevice: {
                    state: {
                        staticSessionId:
                            'mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q@448CCE89D32A733A1632F345:0' as StaticSessionId,
                    },
                    features: {
                        major_version: 2,
                        minor_version: 12,
                        patch_version: 5,
                    },
                },
            },
        }) as unknown as TradingRootStateWithDeviceAndAccounts;

    beforeEach(() => {
        state = { ...getState(), networks: mockNetworksState(supportedCoins) };
    });

    describe('selectTradingBuy', () => {
        it('should return correct data', () => {
            const expectedState = getBuyState() as Record<string, any>;
            expectedState.buyInfo.buyInfo.defaultAmountsOfFiatCurrencies = new Map([
                ['usd', '150'],
                ['eur', '100'],
            ]);
            expectedState.buyInfo.supportedCryptoCurrencies = new Set([
                'eos',
                'bitcoin',
                'ethereum',
                'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                'base--0x0000000000000000000000000000000000000000',
                'ethereum--0xWithoutObjectInCoinsInfo',
            ]);
            expectedState.buyInfo.supportedFiatCurrencies = new Set(['usd', 'eur', 'czk']);

            expect(selectTradingBuy(state)).toEqual(expectedState);
        });

        it('should be stable', () => {
            expect(selectTradingBuy(state)).toBe(selectTradingBuy(state));
        });
    });

    describe('selectTradingExchange', () => {
        it('should return correct data', () => {
            const expectedState = getExchangeState() as Record<string, any>;
            expectedState.exchangeInfo.buyCryptoIds = new Set(['bitcoin']);
            expectedState.exchangeInfo.sellCryptoIds = new Set([
                'eos',
                'bitcoin',
                'ethereum',
                'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                'base--0x0000000000000000000000000000000000000000',
                'ethereum--0xWithoutObjectInCoinsInfo',
            ]);
            expectedState.tradingAccountKey = accountEth.key;

            expect(selectTradingExchange(state)).toEqual(expectedState);
        });

        it('should be stable', () => {
            expect(selectTradingExchange(state)).toBe(selectTradingExchange(state));
        });
    });

    describe('selectTradingBuyInfo', () => {
        it('should return correct data', () => {
            const stateBuy = {
                wallet: {
                    trading: {
                        buy: {
                            buyInfo: {
                                buyInfo: {},
                                providerInfos: {},
                                supportedFiatCurrencies: [] as FiatCurrencyCode[],
                                supportedCryptoCurrencies: [] as CryptoId[],
                            },
                        },
                    },
                },
            } as TradingRootState;

            expect(selectTradingBuyInfo(stateBuy)).toEqual({
                buyInfo: {
                    defaultAmountsOfFiatCurrencies: new Map(),
                },
                providerInfos: {},
                supportedFiatCurrencies: new Set(),
                supportedCryptoCurrencies: new Set(),
            });
        });

        const stateBuyWithUndefinedInfo = {
            wallet: {
                trading: {
                    buy: {},
                },
            },
        } as TradingRootState;

        it('should return undefined', () => {
            expect(selectTradingBuyInfo(stateBuyWithUndefinedInfo)).toEqual(undefined);
        });

        it('should be stable', () => {
            expect(selectTradingBuyInfo(state)).toBe(selectTradingBuyInfo(state));
        });
    });

    describe('selectTradingExchangeInfo', () => {
        it('should return correct data', () => {
            expect(selectTradingExchangeInfo(state)).toEqual({
                providerInfos: { test: expect.objectContaining({ name: 'test' }) },
                buyCryptoIds: new Set(['bitcoin']),
                sellCryptoIds: new Set([
                    'eos',
                    'bitcoin',
                    'ethereum',
                    'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                    'base--0x0000000000000000000000000000000000000000',
                    'ethereum--0xWithoutObjectInCoinsInfo',
                ]),
            });
        });

        const stateExchangeWithUndefinedInfo = {
            wallet: {
                trading: {
                    exchange: {},
                },
            },
        } as TradingRootState;

        it('should return undefined', () => {
            expect(selectTradingExchangeInfo(stateExchangeWithUndefinedInfo)).toEqual(undefined);
        });

        it('should be stable', () => {
            expect(selectTradingExchangeInfo(stateExchangeWithUndefinedInfo)).toBe(
                selectTradingExchangeInfo(stateExchangeWithUndefinedInfo),
            );
        });
    });

    describe('selectTradingSellInfo', () => {
        it('should return correct data', () => {
            const stateExchange = {
                wallet: {
                    trading: {
                        sell: {
                            sellInfo: {
                                providerInfos: {},
                                supportedFiatCurrencies: [] as FiatCurrencyCode[],
                                supportedCryptoCurrencies: [] as CryptoId[],
                            },
                        },
                    },
                },
            } as TradingRootState;

            expect(selectTradingSellInfo(stateExchange)).toEqual({
                providerInfos: {},
                supportedFiatCurrencies: new Set(),
                supportedCryptoCurrencies: new Set(),
            });
        });

        const stateSellWithUndefinedInfo = {
            wallet: {
                trading: {
                    sell: {},
                },
            },
        } as TradingRootState;

        it('should return undefined', () => {
            expect(selectTradingSellInfo(stateSellWithUndefinedInfo)).toEqual(undefined);
        });

        it('should be stable', () => {
            expect(selectTradingSellInfo(stateSellWithUndefinedInfo)).toBe(
                selectTradingSellInfo(stateSellWithUndefinedInfo),
            );
        });
    });

    describe('selectTradingBuyProviders', () => {
        it('should return correct data', () => {
            expect(selectTradingBuyProviders(state)).toEqual(
                state.wallet.trading.buy.buyInfo?.providerInfos,
            );
        });

        it('should be stable', () => {
            expect(selectTradingBuyProviders(state)).toBe(selectTradingBuyProviders(state));
        });
    });

    describe('selectTradingExchangeProviders', () => {
        it('should return correct data', () => {
            expect(selectTradingExchangeProviders(state)).toEqual(
                state.wallet.trading.exchange.exchangeInfo?.providerInfos,
            );
        });

        it('should be stable', () => {
            expect(selectTradingExchangeProviders(state)).toBe(
                selectTradingExchangeProviders(state),
            );
        });
    });

    describe('selectTradingSellProviders', () => {
        it('should return correct data', () => {
            expect(selectTradingSellProviders(state)).toEqual(
                state.wallet.trading.sell.sellInfo?.providerInfos,
            );
        });

        it('should be stable', () => {
            expect(selectTradingSellProviders(state)).toBe(selectTradingSellProviders(state));
        });
    });

    it('selectTradingBuyQuotesRequest should return correct data', () => {
        expect(selectTradingBuyQuotesRequest(state)).toBe(state.wallet.trading.buy.quotesRequest);
    });

    it('selectTradingBuyFormValues should return correct data', () => {
        expect(selectTradingBuyFormValues(state)).toBe(state.wallet.trading.buy.formValues);
    });

    it('selectTradingExchangeQuotesRequest should return correct data', () => {
        expect(selectTradingExchangeQuotesRequest(state)).toBe(
            state.wallet.trading.exchange.quotesRequest,
        );
    });

    it('selectTradingExchangeFormValues should return correct data', () => {
        expect(selectTradingExchangeFormValues(state)).toBe(
            state.wallet.trading.exchange.formValues,
        );
    });

    it('selectTradingSellFormValues should return correct data', () => {
        expect(selectTradingSellFormValues(state)).toBe(state.wallet.trading.sell.formValues);
    });

    it('selectTradingExchangeIsFromRedirect should return correct data', () => {
        state.wallet.trading.exchange.isFromRedirect = true;

        expect(selectTradingExchangeIsFromRedirect(state)).toBe(true);
    });

    it('selectTradingExchangeQuotes should return correct data', () => {
        expect(selectTradingExchangeQuotes(state)).toBe(state.wallet.trading.exchange.quotes);
    });

    it('selectTradingExchangeDexQuoteApprovalPrefetchLoadingByQuoteId should return correct data', () => {
        state.wallet.trading.exchange.dexQuoteApprovalPrefetchLoadingQuoteId = 'quoteId1';

        expect(
            selectTradingExchangeDexQuoteApprovalPrefetchLoadingByQuoteId(state, 'quoteId1'),
        ).toBe(true);
        expect(
            selectTradingExchangeDexQuoteApprovalPrefetchLoadingByQuoteId(state, 'quoteId2'),
        ).toBe(false);
        expect(
            selectTradingExchangeDexQuoteApprovalPrefetchLoadingByQuoteId(state, undefined),
        ).toBe(false);
    });

    it('selectTradingSellQuotesRequest should return correct data', () => {
        expect(selectTradingSellQuotesRequest(state)).toBe(state.wallet.trading.sell.quotesRequest);
    });

    it('selectTradingSellIsFromRedirect should return correct data', () => {
        state.wallet.trading.sell.isFromRedirect = true;

        expect(selectTradingSellIsFromRedirect(state)).toBe(true);
    });

    it('selectTradingBuySelectedQuote should return correct data', () => {
        expect(selectTradingBuySelectedQuote(state)).toBe(state.wallet.trading.buy.selectedQuote);
    });

    it('selectTradingExchangeSelectedQuote should return correct data', () => {
        expect(selectTradingExchangeSelectedQuote(state)).toBe(
            state.wallet.trading.exchange.selectedQuote,
        );
    });

    it('selectTradingExchangeSelectedQuoteSwapSlippage should return correct data', () => {
        expect(selectTradingExchangeSelectedQuoteSwapSlippage(state)).toBe(
            state.wallet.trading.exchange.selectedQuote?.swapSlippage,
        );
    });

    it('selectTradingExchangeSelectedQuoteIsDex should return correct data', () => {
        expect(selectTradingExchangeSelectedQuoteIsDex(state)).toBe(
            state.wallet.trading.exchange.selectedQuote?.isDex,
        );
    });

    it('selectTradingSellSelectedQuote should return correct data', () => {
        expect(selectTradingSellSelectedQuote(state)).toBe(state.wallet.trading.sell.selectedQuote);
    });

    it('selectTradingTrades should return correct data', () => {
        expect(selectTradingTrades(state)).toBe(state.wallet.trading.trades);
    });

    describe('selectTradedAccountKeys', () => {
        it('should return unique account keys across all trades (send, receive, selected)', () => {
            expect(selectTradedAccountKeys(state)).toEqual([accountEth.key, accountBtc.key]);
        });

        it('should be empty when there are no trades', () => {
            state.wallet.trading.trades = [];

            expect(selectTradedAccountKeys(state)).toEqual([]);
        });
    });

    describe('selectDeviceTradingTradesOrderedByDate', () => {
        it('should return trades ordered by date in descending order', () => {
            const result = selectDeviceTradingTradesOrderedByDate(state);

            expect(result).toHaveLength(5);
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const item0: (typeof result)[number] = result[0];
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const item1: (typeof result)[number] = result[1];
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const item2: (typeof result)[number] = result[2];
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const item3: (typeof result)[number] = result[3];
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const item4: (typeof result)[number] = result[4];
            expect(item0.data.orderId).toBe('orderId4');
            expect(item1.data.orderId).toBe('orderId3');
            expect(item2.data.orderId).toBe('orderId2');
            expect(item3.data.orderId).toBe('orderId1');
            expect(item4.data.orderId).toBe('orderId5');
        });

        it('should be stable', () => {
            const first = selectDeviceTradingTradesOrderedByDate(state);
            const second = selectDeviceTradingTradesOrderedByDate(state);

            expect(first).toBe(second);
        });
    });

    it('selectDeviceHasTradingTradesOfTradeType should return correctly whether there is a trade', () => {
        expect(selectDeviceHasTradingTrades(state)).toBe(true);
    });

    it('selectTradingTradeByOrderId should find trade for correct orderId', () => {
        expect(selectTradingTradeByOrderId(state, 'orderId1')).toBeDefined();
    });

    it('selectTradingTradeByOrderId should return undefined when orderId is not found', () => {
        expect(selectTradingTradeByOrderId(state, 'unknown_order')).toBeUndefined();
    });

    describe('selectTradingAccountKeyByOrderId', () => {
        const buyAccountKey = mockAccountKey({ descriptor: 'buyAccount' });
        const sellAccountKey = mockAccountKey({ descriptor: 'sellAccount' });
        const exchangeAccountKey = mockAccountKey({ descriptor: 'exchangeAccount' });

        beforeEach(() => {
            state.wallet.trading.trades = [
                {
                    tradeType: 'buy',
                    key: 'buy1',
                    date: '2024-01-01T00:00:00.000Z',
                    data: { orderId: 'buy-order' },
                    selectedAccountKey: buyAccountKey,
                    receiveAccountKey: undefined,
                },
                {
                    tradeType: 'sell',
                    key: 'sell1',
                    date: '2024-01-01T00:00:00.000Z',
                    data: { orderId: 'sell-order' },
                    sendAccountKey: sellAccountKey,
                },
                {
                    tradeType: 'exchange',
                    key: 'exchange1',
                    date: '2024-01-01T00:00:00.000Z',
                    data: { orderId: 'exchange-order' },
                    sendAccountKey: exchangeAccountKey,
                },
            ];
        });

        it.each([
            ['buy-order', buyAccountKey],
            ['sell-order', sellAccountKey],
            ['exchange-order', exchangeAccountKey],
        ])('should select the account of the trade with order %s', (orderId, accountKey) => {
            expect(selectTradingAccountKeyByOrderId(state, orderId)).toBe(accountKey);
        });

        it('should return undefined for an unknown order', () => {
            expect(selectTradingAccountKeyByOrderId(state, 'unknown-order')).toBeUndefined();
        });
    });

    describe('selectTradingSellActiveTrade', () => {
        const sellTrade: TradingTransactionSell = {
            tradeType: 'sell',
            key: 'sell1',
            date: '2024-01-01T00:00:00.000Z',
            data: { orderId: 'orderId1' },
            sendAccountKey: undefined,
        };
        const exchangeTrade: TradingTransactionExchange = {
            tradeType: 'exchange',
            key: 'exchange1',
            date: '2024-01-01T00:00:00.000Z',
            data: { orderId: 'orderId2' },
            sendAccountKey: undefined,
        };
        const buildState = (transactionId: string | undefined): TradingRootState => ({
            wallet: {
                trading: {
                    ...initialState,
                    sell: { ...initialState.sell, transactionId },
                    trades: [sellTrade, exchangeTrade],
                },
            },
        });

        it('should return the sell trade matching the sell transactionId', () => {
            expect(selectTradingSellActiveTrade(buildState('sell1'))).toEqual(sellTrade);
        });

        it.each([
            ['a non-sell trade sharing the same key', 'exchange1'],
            ['no active sell transactionId', undefined],
            ['a transactionId matching no trade', 'unknown'],
        ])('should return undefined for %s', (_, transactionId) => {
            expect(selectTradingSellActiveTrade(buildState(transactionId))).toBeUndefined();
        });
    });

    describe('selectTradingTxPayoutTrade', () => {
        const sendTxid = 'sendTxid';
        const payoutTxid = 'payoutTxid';
        const crossChainSwap: TradingTransactionExchange = {
            tradeType: 'exchange',
            key: 'exchange1',
            date: '2024-01-01T00:00:00.000Z',
            sendAccountKey: undefined,
            sendTxid,
            data: {
                send: 'bitcoin' as CryptoId,
                receive: 'ethereum' as CryptoId,
                receiveTxHash: payoutTxid,
            },
        };
        const buildState = (trade: TradingTransactionExchange): TradingRootState => ({
            wallet: { trading: { ...initialState, trades: [trade] } },
        });

        it('finds the swap whose provider payout the transaction is', () => {
            expect(selectTradingTxPayoutTrade(buildState(crossChainSwap), payoutTxid)).toBe(
                crossChainSwap,
            );
        });

        it('does not treat the send transaction as a payout', () => {
            const sendTxState = buildState({
                ...crossChainSwap,
                data: { ...crossChainSwap.data, receiveTxHash: sendTxid },
            });

            expect(selectTradingTxPayoutTrade(sendTxState, sendTxid)).toBeUndefined();
        });

        it('does not treat a DEX swap hash as a payout', () => {
            const dexState = buildState({
                ...crossChainSwap,
                sendTxid: undefined,
                data: { ...crossChainSwap.data, isDex: true },
            });

            expect(selectTradingTxPayoutTrade(dexState, payoutTxid)).toBeUndefined();
        });

        it('has no swap for a transaction no swap references', () => {
            expect(
                selectTradingTxPayoutTrade(buildState(crossChainSwap), 'unknownTxid'),
            ).toBeUndefined();
        });
    });

    describe('trade transaction location', () => {
        const sendAccount = mockWalletAccount({
            symbol: asNetworkSymbol('btc'),
            descriptor: asAccountDescriptor('btcDescriptor'),
        });
        const receiveAccount = mockWalletAccount({
            symbol: asNetworkSymbol('eth'),
            descriptor: asAccountDescriptor('ethDescriptor'),
        });
        const sendTxid = 'sendTxid';
        const loadedPayoutTxid = 'loadedPayoutTxid';
        const notLoadedPayoutTxid = 'notLoadedPayoutTxid';
        const crossChainSwap: TradingTransactionExchange = {
            tradeType: 'exchange',
            key: 'exchange1',
            date: '2024-01-01T00:00:00.000Z',
            sendAccountKey: sendAccount.key,
            receiveAccountKey: receiveAccount.key,
            sendTxid,
            data: {
                send: 'bitcoin' as CryptoId,
                receive: 'ethereum' as CryptoId,
                receiveTxHash: notLoadedPayoutTxid,
            },
        };
        const txLocationState: TradingTxRootState = {
            wallet: {
                trading: { ...initialState, trades: [crossChainSwap] },
                accounts: [sendAccount, receiveAccount],
                explorer: explorerInitialState,
                transactions: {
                    ...transactionsInitialState,
                    transactions: {
                        [sendAccount.key]: [{ txid: sendTxid } as WalletAccountTransaction],
                        [receiveAccount.key]: [
                            { txid: loadedPayoutTxid } as WalletAccountTransaction,
                        ],
                    },
                },
            },
        };

        describe('selectTradingTxAccountKey', () => {
            it('prefers the receive account when it holds the transaction', () => {
                expect(
                    selectTradingTxAccountKey(
                        txLocationState,
                        loadedPayoutTxid,
                        sendAccount.key,
                        receiveAccount.key,
                    ),
                ).toBe(receiveAccount.key);
            });

            it('falls back to the send account when it holds the transaction', () => {
                expect(
                    selectTradingTxAccountKey(
                        txLocationState,
                        sendTxid,
                        sendAccount.key,
                        receiveAccount.key,
                    ),
                ).toBe(sendAccount.key);
            });

            it('has no account for a transaction neither account has loaded', () => {
                expect(
                    selectTradingTxAccountKey(
                        txLocationState,
                        notLoadedPayoutTxid,
                        sendAccount.key,
                        receiveAccount.key,
                    ),
                ).toBeUndefined();
            });
        });

        describe('selectTradingTxExplorerUrl', () => {
            it('links a swap payout to the explorer of the receive network', () => {
                expect(
                    selectTradingTxExplorerUrl(
                        txLocationState,
                        notLoadedPayoutTxid,
                        sendAccount.key,
                    ),
                ).toBe(getTxExplorerUrl(explorerInitialState.eth.default, notLoadedPayoutTxid));
            });

            it('links any other transaction to the explorer of the send network', () => {
                expect(
                    selectTradingTxExplorerUrl(txLocationState, 'otherTxid', sendAccount.key),
                ).toBe(getTxExplorerUrl(explorerInitialState.btc.default, 'otherTxid'));
            });

            it('has no link for a payout on a network Suite does not know', () => {
                const unknownNetworkState: TradingTxRootState = {
                    ...txLocationState,
                    wallet: {
                        ...txLocationState.wallet,
                        trading: {
                            ...initialState,
                            trades: [
                                {
                                    ...crossChainSwap,
                                    data: {
                                        ...crossChainSwap.data,
                                        receive: 'unknown-network' as CryptoId,
                                    },
                                },
                            ],
                        },
                    },
                };

                expect(
                    selectTradingTxExplorerUrl(
                        unknownNetworkState,
                        notLoadedPayoutTxid,
                        sendAccount.key,
                    ),
                ).toBeUndefined();
            });

            it('has no link without a payout network or a send account', () => {
                expect(
                    selectTradingTxExplorerUrl(txLocationState, 'otherTxid', undefined),
                ).toBeUndefined();
            });
        });
    });

    describe('selectTradingExchangeActiveTrade', () => {
        const sellTrade: TradingTransactionSell = {
            tradeType: 'sell',
            key: 'sell1',
            date: '2024-01-01T00:00:00.000Z',
            data: { orderId: 'orderId1' },
            sendAccountKey: undefined,
        };
        const exchangeTrade: TradingTransactionExchange = {
            tradeType: 'exchange',
            key: 'exchange1',
            date: '2024-01-01T00:00:00.000Z',
            data: { orderId: 'orderId2' },
            sendAccountKey: undefined,
        };
        const buildState = (transactionId: string | undefined): TradingRootState => ({
            wallet: {
                trading: {
                    ...initialState,
                    exchange: { ...initialState.exchange, transactionId },
                    trades: [sellTrade, exchangeTrade],
                },
            },
        });

        it('should return the exchange trade matching the exchange transactionId', () => {
            expect(selectTradingExchangeActiveTrade(buildState('orderId2'))).toEqual(exchangeTrade);
        });

        it.each([
            ['no active exchange transactionId', undefined],
            ['a transactionId matching no trade', 'unknown'],
        ])('should return undefined for %s', (_, transactionId) => {
            expect(selectTradingExchangeActiveTrade(buildState(transactionId))).toBeUndefined();
        });
    });

    describe('selectTradingCoinInfoByCryptoId', () => {
        it('should return coin data', () => {
            expect(selectTradingCoinInfoByCryptoId(state, 'bitcoin' as CryptoId)).toEqual({
                symbol: 'btc',
                name: 'Bitcoin',
                coingeckoId: 'bitcoin',
                services: {
                    buy: true,
                    sell: true,
                    exchange: true,
                },
            });
        });

        it('should not return any data', () => {
            expect(selectTradingCoinInfoByCryptoId(state, undefined)).toBeUndefined();
        });
    });

    describe('selectTradingCoinSymbolByCryptoId', () => {
        it('should return coin symbol', () => {
            expect(selectTradingCoinSymbolByCryptoId(state, 'bitcoin' as CryptoId)).toBe('BTC');
        });

        it('should not return any data', () => {
            expect(selectTradingCoinSymbolByCryptoId(state, undefined)).toBeUndefined();
        });
    });

    it('selectTradingPlatformByCryptoId should return platform data', () => {
        expect(selectTradingPlatformByCryptoId(state, 'ethereum' as CryptoId)).toEqual({
            id: 'ethereum',
            name: 'Ethereum',
            nativeCoinSymbol: 'eth',
        });
    });

    describe('selectTradingSymbolAndContractAddressByCryptoId', () => {
        it.each([
            ['bitcoin', { coinSymbol: 'BTC', contractAddress: undefined }],
            [
                'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                {
                    coinSymbol: 'USDC',
                    contractAddress: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                },
            ],
        ] as [CryptoId, { coinSymbol: string; contractAddress: string }][])(
            'should return correct data for cryptoId [%s]',
            (cryptoId, expectedResult) => {
                expect(selectTradingSymbolAndContractAddressByCryptoId(state, cryptoId)).toEqual(
                    expectedResult,
                );
            },
        );

        it('should be stable', () => {
            expect(
                selectTradingSymbolAndContractAddressByCryptoId(state, 'bitcoin' as CryptoId),
            ).toBe(selectTradingSymbolAndContractAddressByCryptoId(state, 'bitcoin' as CryptoId));
        });
    });

    describe('selectTradingBuySupportedCryptoIds', () => {
        it('should select only coins presented in buyInfo and info', () => {
            expect(selectTradingBuySupportedCryptoIds(state)).toEqual([
                'bitcoin',
                'ethereum',
                'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                'base--0x0000000000000000000000000000000000000000',
            ]);
        });

        it('should order coins as they come in info', () => {
            const buyInfo = getBuyState().buyInfo!;

            state.wallet.trading.buy.buyInfo = {
                ...buyInfo,
                supportedCryptoCurrencies: [
                    'base--0x0000000000000000000000000000000000000000',
                    'ethereum',
                    'bitcoin',
                ] as CryptoId[],
            };

            expect(selectTradingBuySupportedCryptoIds(state)).toEqual([
                'bitcoin',
                'ethereum',
                'base--0x0000000000000000000000000000000000000000',
            ]);
        });

        it('should be stable', () => {
            const first = selectTradingBuySupportedCryptoIds(state);
            const second = selectTradingBuySupportedCryptoIds(state);

            expect(first).toBe(second);
        });

        it('should be empty array when platforms are not set', () => {
            state.wallet.trading.info.platforms = undefined;

            expect(selectTradingBuySupportedCryptoIds(state)).toEqual([]);
        });

        it('should be empty array when coins are not set', () => {
            state.wallet.trading.info.coins = undefined;

            expect(selectTradingBuySupportedCryptoIds(state)).toEqual([]);
        });

        it('should be empty array when supportedCryptoCurrencies are not set', () => {
            state.wallet.trading.buy.buyInfo = undefined;

            expect(selectTradingBuySupportedCryptoIds(state)).toEqual([]);
        });
    });

    describe('selectHasTradingBuyProviders', () => {
        it('should be true once the buy catalog lists a provider', () => {
            expect(selectHasTradingBuyProviders(state)).toBe(true);
        });

        it('should be false before the buy catalog loads', () => {
            state.wallet.trading.buy.buyInfo = undefined;

            expect(selectHasTradingBuyProviders(state)).toBe(false);
        });

        it('should be false when the provider list failed to load', () => {
            const buyInfo = getBuyState().buyInfo!;

            state.wallet.trading.buy.buyInfo = {
                ...buyInfo,
                buyInfo: { ...buyInfo.buyInfo, providers: [] },
            };

            expect(selectHasTradingBuyProviders(state)).toBe(false);
        });
    });

    describe('selectIsTradingBuyAvailableForNetworkSymbol', () => {
        const btc = asNetworkSymbol('btc');
        const zec = asNetworkSymbol('zec');

        it('should follow the loaded catalog', () => {
            expect(selectIsTradingBuyAvailableForNetworkSymbol(state, btc)).toBe(true);
            expect(selectIsTradingBuyAvailableForNetworkSymbol(state, zec)).toBe(false);
        });

        it('should not count a token as its native coin', () => {
            const buyInfo = getBuyState().buyInfo!;

            state.wallet.trading.buy.buyInfo = {
                ...buyInfo,
                supportedCryptoCurrencies: [
                    'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                    'bitcoin',
                ] as CryptoId[],
            };

            expect(selectIsTradingBuyAvailableForNetworkSymbol(state, btc)).toBe(true);
            expect(selectIsTradingBuyAvailableForNetworkSymbol(state, asNetworkSymbol('eth'))).toBe(
                false,
            );
        });

        it('should keep buying available while buy info is not loaded', () => {
            state.wallet.trading.buy.buyInfo = undefined;

            expect(selectIsTradingBuyAvailableForNetworkSymbol(state, zec)).toBe(true);
        });

        it('should keep buying available when the provider list failed to load', () => {
            const buyInfo = getBuyState().buyInfo!;

            state.wallet.trading.buy.buyInfo = {
                ...buyInfo,
                buyInfo: { ...buyInfo.buyInfo, providers: [] },
                supportedCryptoCurrencies: [],
            };

            expect(selectIsTradingBuyAvailableForNetworkSymbol(state, zec)).toBe(true);
        });

        it('should follow the buy catalog without the coin info', () => {
            state.wallet.trading.info = {};

            expect(selectIsTradingBuyAvailableForNetworkSymbol(state, btc)).toBe(true);
            expect(selectIsTradingBuyAvailableForNetworkSymbol(state, zec)).toBe(false);
        });
    });

    describe('selectTradingSellSupportedCryptoIds', () => {
        it('should select only coins presented in sellInfo and info', () => {
            expect(selectTradingSellSupportedCryptoIds(state)).toEqual([
                'bitcoin',
                'ethereum',
                'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                'base--0x0000000000000000000000000000000000000000',
            ]);
        });

        it('should be stable', () => {
            const first = selectTradingSellSupportedCryptoIds(state);
            const second = selectTradingSellSupportedCryptoIds(state);

            expect(first).toBe(second);
        });

        it('should be empty array when platforms are not set', () => {
            state.wallet.trading.info.platforms = undefined;

            expect(selectTradingSellSupportedCryptoIds(state)).toEqual([]);
        });

        it('should be empty array when coins are not set', () => {
            state.wallet.trading.info.coins = undefined;

            expect(selectTradingSellSupportedCryptoIds(state)).toEqual([]);
        });

        it('should be empty array when supportedCryptoCurrencies are not set', () => {
            state.wallet.trading.sell.sellInfo = undefined;

            expect(selectTradingSellSupportedCryptoIds(state)).toEqual([]);
        });
    });

    describe('selectTradingExchangeSellCryptoIds', () => {
        it('should select only coins presented in exchangeInfo and info', () => {
            expect(selectTradingExchangeSellCryptoIds(state)).toEqual([
                'bitcoin',
                'ethereum',
                'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                'base--0x0000000000000000000000000000000000000000',
            ]);
        });

        it('should be stable', () => {
            const first = selectTradingExchangeSellCryptoIds(state);
            const second = selectTradingExchangeSellCryptoIds(state);

            expect(first).toBe(second);
        });

        it('should be empty array when platforms are not set', () => {
            state.wallet.trading.info.platforms = undefined;

            expect(selectTradingExchangeSellCryptoIds(state)).toEqual([]);
        });

        it('should be empty array when coins are not set', () => {
            state.wallet.trading.info.coins = undefined;

            expect(selectTradingExchangeSellCryptoIds(state)).toEqual([]);
        });

        it('should be empty array when sellCryptoIds are not set', () => {
            state.wallet.trading.exchange.exchangeInfo = undefined;

            expect(selectTradingExchangeSellCryptoIds(state)).toEqual([]);
        });
    });

    describe('selectTradingExchangeBuyCryptoIds', () => {
        it('should select only coins presented in exchangeInfo and info', () => {
            expect(selectTradingExchangeBuyCryptoIds(state)).toEqual(['bitcoin']);
        });

        it('should be stable', () => {
            const first = selectTradingExchangeBuyCryptoIds(state);
            const second = selectTradingExchangeBuyCryptoIds(state);

            expect(first).toBe(second);
        });

        it('should be empty array when platforms are not set', () => {
            state.wallet.trading.info.platforms = undefined;

            expect(selectTradingExchangeBuyCryptoIds(state)).toEqual([]);
        });

        it('should be empty array when coins are not set', () => {
            state.wallet.trading.info.coins = undefined;

            expect(selectTradingExchangeBuyCryptoIds(state)).toEqual([]);
        });

        it('should be empty array when buyCryptoIds are not set', () => {
            state.wallet.trading.exchange.exchangeInfo = undefined;

            expect(selectTradingExchangeBuyCryptoIds(state)).toEqual([]);
        });
    });

    describe('selectTradingBuyIsLoading', () => {
        it('should be false when trading is not loading', () => {
            expect(selectTradingBuyIsLoading(state)).toBe(false);
        });

        it('should be true when trading is loading', () => {
            state.wallet.trading.buy.isLoading = true;

            expect(selectTradingBuyIsLoading(state)).toBe(true);
        });
    });

    it('selectTradingBuyAmountLimits should return correct data', () => {
        state.wallet.trading.buy.amountLimits = {
            currency: 'BTC',
            minFiat: '20',
            maxFiat: '2000',
        };

        expect(selectTradingBuyAmountLimits(state)).toEqual(state.wallet.trading.buy.amountLimits);
    });

    describe('selectTradingBuyQuotes', () => {
        it('should return quotes', () => {
            expect(selectTradingBuyQuotes(state)).toBe(state.wallet.trading.buy.quotes);
        });
    });

    describe('selectTradingBuyQuotesByPaymentMethod', () => {
        it('should filter quotes by payment method and ignore quote errors', () => {
            state.wallet.trading.buy.quotes = [
                {
                    ...state.wallet.trading.buy.quotes[0],
                    orderId: 'orderId-buy-fixed-1',
                    paymentMethod: 'eps',
                },
                {
                    ...state.wallet.trading.buy.quotes[1],
                    orderId: 'orderId-buy-fixed-2',
                    paymentMethod: 'eps',
                    error: 'Quote unavailable',
                },
                {
                    ...state.wallet.trading.buy.quotes[2],
                    orderId: 'orderId-buy-fixed-3',
                    paymentMethod: 'creditCard',
                },
            ];

            expect(selectTradingBuyQuotesByPaymentMethod(state, 'eps')).toEqual([
                state.wallet.trading.buy.quotes[0],
            ]);
        });

        it('should be stable', () => {
            expect(selectTradingBuyQuotesByPaymentMethod(state, 'eps')).toBe(
                selectTradingBuyQuotesByPaymentMethod(state, 'eps'),
            );
        });
    });

    describe('selectTradingBuyOfferQuotes', () => {
        it('should deduplicate quotes of the selected payment method by provider', () => {
            state.wallet.trading.buy.quotes = [
                {
                    ...state.wallet.trading.buy.quotes[0],
                    orderId: 'orderId-buy-offer-1',
                    paymentMethod: 'eps',
                    exchange: 'topper',
                },
                {
                    ...state.wallet.trading.buy.quotes[1],
                    orderId: 'orderId-buy-offer-2',
                    paymentMethod: 'eps',
                    exchange: 'topper',
                },
                {
                    ...state.wallet.trading.buy.quotes[2],
                    orderId: 'orderId-buy-offer-3',
                    paymentMethod: 'eps',
                    exchange: 'banxa',
                },
            ];

            expect(selectTradingBuyOfferQuotes(state, 'eps')).toEqual([
                state.wallet.trading.buy.quotes[1],
                state.wallet.trading.buy.quotes[2],
            ]);
        });

        it('should be stable', () => {
            expect(selectTradingBuyOfferQuotes(state, 'eps')).toBe(
                selectTradingBuyOfferQuotes(state, 'eps'),
            );
        });
    });

    describe('bestBuyQuotePerPaymentMethodProjection', () => {
        it('should return the first valid quote for each payment method sorted by rate', () => {
            const quotes = state.wallet.trading.buy.quotes.map(quote => ({
                ...quote,
                paymentMethodName: quote.paymentMethod,
            }));

            expect(bestBuyQuotePerPaymentMethodProjection(quotes)).toEqual([
                expect.objectContaining({ orderId: 'orderId3' }),
                expect.objectContaining({ orderId: 'orderId1' }),
            ]);
        });
    });

    describe('selectTradingExchangeIsLoading', () => {
        it('should be false when trading is not loading', () => {
            expect(selectTradingExchangeIsLoading(state)).toBe(false);
        });

        it('should be true when trading is loading', () => {
            state.wallet.trading.exchange.isLoading = true;

            expect(selectTradingExchangeIsLoading(state)).toBe(true);
        });
    });

    it('selectTradingExchangeAmountLimits should return correct data', () => {
        state.wallet.trading.exchange.amountLimits = {
            currency: 'BTC',
            minCrypto: '0.001',
            maxCrypto: '10',
        };

        expect(selectTradingExchangeAmountLimits(state)).toEqual(
            state.wallet.trading.exchange.amountLimits,
        );
    });

    describe('selectGroupedTradingExchangeQuotes', () => {
        beforeEach(() => {
            state.wallet.trading.exchange.exchangeInfo = {
                providerInfos: {
                    'fixed-provider': { isFixedRate: true },
                    'float-provider': { isFixedRate: false },
                },
                buyCryptoIds: ['bitcoin'] as CryptoId[],
                sellCryptoIds: ['ethereum'] as CryptoId[],
            } as unknown as ExchangeInfo;
            state.wallet.trading.exchange.quotes = [
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'fixed-quote',
                    exchange: 'fixed-provider',
                    isDex: false,
                },
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'float-quote',
                    exchange: 'float-provider',
                    isDex: false,
                },
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'dex-quote',
                    exchange: 'dex-provider',
                    isDex: true,
                },
            ];
        });

        it('should group exchange quotes into fixed, float, and dex buckets', () => {
            expect(selectGroupedTradingExchangeQuotes(state)).toEqual({
                fixed: [expect.objectContaining({ quoteId: 'fixed-quote' })],
                float: [expect.objectContaining({ quoteId: 'float-quote' })],
                dex: [expect.objectContaining({ quoteId: 'dex-quote' })],
            });
        });

        it('should be stable', () => {
            expect(selectGroupedTradingExchangeQuotes(state)).toBe(
                selectGroupedTradingExchangeQuotes(state),
            );
        });
    });

    describe('selectGroupedExchangeQuotes', () => {
        beforeEach(() => {
            state.wallet.trading.exchange.exchangeInfo = {
                providerInfos: {
                    'fixed-provider': { isFixedRate: true },
                    'float-provider': { isFixedRate: false },
                },
                buyCryptoIds: ['bitcoin'] as CryptoId[],
                sellCryptoIds: ['ethereum'] as CryptoId[],
            } as unknown as ExchangeInfo;
            state.wallet.trading.exchange.quotes = [
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'fixed-quote',
                    exchange: 'fixed-provider',
                    isDex: false,
                },
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'float-quote',
                    exchange: 'float-provider',
                    isDex: false,
                },
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'dex-quote',
                    exchange: 'dex-provider',
                    isDex: true,
                },
            ];
        });

        it('should group quotes into fixed and float only, treating unrecognized providers as float', () => {
            expect(selectGroupedExchangeQuotes(state)).toEqual({
                fixed: [expect.objectContaining({ quoteId: 'fixed-quote' })],
                float: [
                    expect.objectContaining({ quoteId: 'float-quote' }),
                    expect.objectContaining({ quoteId: 'dex-quote' }),
                ],
            });
        });

        it('should be stable', () => {
            expect(selectGroupedExchangeQuotes(state)).toBe(selectGroupedExchangeQuotes(state));
        });
    });

    describe('selectTradingExchangeDexQuotes', () => {
        it('should return dex exchange quotes only', () => {
            state.wallet.trading.exchange.exchangeInfo = {
                providerInfos: {},
                buyCryptoIds: ['bitcoin'] as CryptoId[],
                sellCryptoIds: ['ethereum'] as CryptoId[],
            } as unknown as ExchangeInfo;
            state.wallet.trading.exchange.quotes = [
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'cex-quote',
                    isDex: false,
                },
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'dex-quote',
                    isDex: true,
                },
            ];

            expect(selectTradingExchangeDexQuotes(state)).toEqual([
                expect.objectContaining({ quoteId: 'dex-quote' }),
            ]);
        });
    });

    describe('selectTradingExchangeCexQuotes', () => {
        it('should return non-dex exchange quotes only', () => {
            state.wallet.trading.exchange.exchangeInfo = {
                providerInfos: {
                    'fixed-provider': { isFixedRate: true },
                    'float-provider': { isFixedRate: false },
                },
                buyCryptoIds: ['bitcoin'] as CryptoId[],
                sellCryptoIds: ['ethereum'] as CryptoId[],
            } as unknown as ExchangeInfo;
            state.wallet.trading.exchange.quotes = [
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'fixed-quote',
                    exchange: 'fixed-provider',
                    isDex: false,
                },
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'float-quote',
                    exchange: 'float-provider',
                    isDex: false,
                },
                {
                    ...tradeApiFixtures.exchangeTrade,
                    quoteId: 'dex-quote',
                    isDex: true,
                },
            ];

            expect(selectTradingExchangeCexQuotes(state)).toEqual([
                expect.objectContaining({ quoteId: 'fixed-quote' }),
                expect.objectContaining({ quoteId: 'float-quote' }),
            ]);
        });
    });

    describe('selectTradingSelectedQuoteByFormValues', () => {
        describe('buy', () => {
            beforeEach(() => {
                state.wallet.trading.buy.quotes = [
                    {
                        ...state.wallet.trading.buy.quotes[0],
                        orderId: 'orderId-selected-quote-1',
                        paymentMethod: 'eps',
                        exchange: 'topper',
                    },
                    {
                        ...state.wallet.trading.buy.quotes[1],
                        orderId: 'orderId-selected-quote-2',
                        paymentMethod: 'eps',
                        exchange: 'banxa',
                    },
                    {
                        ...state.wallet.trading.buy.quotes[2],
                        orderId: 'orderId-selected-quote-3',
                        paymentMethod: 'creditCard',
                        exchange: 'topper',
                    },
                ];
            });

            it('should return the first quote of the payment method when no provider is selected', () => {
                expect(
                    selectTradingSelectedQuoteByFormValues(state, 'buy', {
                        paymentMethod: 'eps',
                    }),
                ).toBe(state.wallet.trading.buy.quotes[0]);
            });

            it('should return the quote of the selected provider and payment method', () => {
                expect(
                    selectTradingSelectedQuoteByFormValues(state, 'buy', {
                        provider: 'banxa',
                        paymentMethod: 'eps',
                    }),
                ).toBe(state.wallet.trading.buy.quotes[1]);
            });

            it('should return undefined when the provider has no quote of the payment method', () => {
                expect(
                    selectTradingSelectedQuoteByFormValues(state, 'buy', {
                        provider: 'banxa',
                        paymentMethod: 'creditCard',
                    }),
                ).toBeUndefined();
            });

            it('should return undefined when no payment method is selected', () => {
                expect(selectTradingSelectedQuoteByFormValues(state, 'buy', {})).toBeUndefined();
            });
        });

        describe('sell', () => {
            beforeEach(() => {
                const quoteDraft = state.wallet.trading.sell.quotes[0];

                state.wallet.trading.sell.quotes = [
                    {
                        ...quoteDraft,
                        orderId: 'orderId-selected-quote-1',
                        paymentMethod: 'creditCard',
                        exchange: 'btcdirect',
                    },
                    {
                        ...quoteDraft,
                        orderId: 'orderId-selected-quote-2',
                        paymentMethod: 'creditCard',
                        exchange: 'moonpay',
                    },
                ];
            });

            it('should return the quote of the selected provider and payment method', () => {
                expect(
                    selectTradingSelectedQuoteByFormValues(state, 'sell', {
                        provider: 'moonpay',
                        paymentMethod: 'creditCard',
                    }),
                ).toBe(state.wallet.trading.sell.quotes[1]);
            });
        });

        describe('exchange', () => {
            beforeEach(() => {
                state.wallet.trading.exchange.exchangeInfo = {
                    providerInfos: {
                        'fixed-provider': { isFixedRate: true },
                        'float-provider': { isFixedRate: false },
                    },
                    buyCryptoIds: ['bitcoin'] as CryptoId[],
                    sellCryptoIds: ['ethereum'] as CryptoId[],
                } as unknown as ExchangeInfo;
                state.wallet.trading.exchange.quotes = [
                    {
                        ...tradeApiFixtures.exchangeTrade,
                        quoteId: 'fixed-quote',
                        exchange: 'fixed-provider',
                        isDex: false,
                    },
                    {
                        ...tradeApiFixtures.exchangeTrade,
                        quoteId: 'float-quote',
                        exchange: 'float-provider',
                        isDex: false,
                    },
                    {
                        ...tradeApiFixtures.exchangeTrade,
                        quoteId: 'dex-quote',
                        exchange: 'dex-provider',
                        isDex: true,
                    },
                ];
            });

            it('should return the cex quote of the selected provider', () => {
                expect(
                    selectTradingSelectedQuoteByFormValues(state, 'exchange', {
                        provider: 'float-provider',
                        exchangeType: 'CEX',
                    }),
                ).toBe(state.wallet.trading.exchange.quotes[1]);
            });

            it('should fall back to the first cex quote when the provider has no quote', () => {
                expect(
                    selectTradingSelectedQuoteByFormValues(state, 'exchange', {
                        provider: 'unknown-provider',
                        exchangeType: 'CEX',
                    }),
                ).toBe(state.wallet.trading.exchange.quotes[0]);
            });

            it('should return the dex quote when the dex exchange type is selected', () => {
                expect(
                    selectTradingSelectedQuoteByFormValues(state, 'exchange', {
                        exchangeType: 'DEX',
                    }),
                ).toBe(state.wallet.trading.exchange.quotes[2]);
            });
        });
    });

    it('selectTradingExchangeFormStep should return formStep', () => {
        expect(selectTradingExchangeFormStep(state)).toBe('RECEIVING_ADDRESS');
    });

    it('selectTradingSellFormStep should return formStep', () => {
        expect(selectTradingSellFormStep(state)).toBe('BANK_ACCOUNT');
    });

    it('selectTradingModalAccountKey should return stable modalAccountKey', () => {
        expect(selectTradingModalAccountKey(state)).toEqual('modalAccountKey');
    });
    it('selectTradingSellAccountKey should return undefined when tradingAccountKey is not set', () => {
        state.wallet.trading.sell.tradingAccountKey = undefined;

        expect(selectTradingSellAccountKey(state)).toBeUndefined();
    });

    it('selectTradingSellAccountKey should return the correct account key when set', () => {
        const testAccountKey: AccountKey = mockAccountKey({ descriptor: 'testAccountKey123' });

        (state as TradingRootState).wallet.trading.sell.tradingAccountKey = testAccountKey;

        expect(selectTradingSellAccountKey(state)).toBe(testAccountKey);
    });

    it('selectTradingSellAccountKey should be stable', () => {
        expect(selectTradingSellAccountKey(state)).toBe(selectTradingSellAccountKey(state));
    });

    it('selectTradingPrefilledFromAccount should return stable prefilledFromAccount ', () => {
        expect(selectTradingPrefilledFromAccount(state)).toEqual({
            cryptoId: 'bitcoin',
            descriptor: 'btc-desc',
        });
    });

    describe('selectTradingFormCryptoId', () => {
        const eligibleBtc = mockWalletAccount({
            symbol: asNetworkSymbol('btc'),
            deviceState: accountBtc.deviceState as StaticSessionId,
            balance: '1000000',
            formattedBalance: '0.01',
        });
        const eligibleEth = mockWalletAccount({
            symbol: asNetworkSymbol('eth'),
            deviceState: accountEth.deviceState as StaticSessionId,
            balance: '1000000000000000000',
            formattedBalance: '1',
            tokens: [],
        });

        let formState: TradingFormAccountRootState;

        beforeEach(() => {
            formState = {
                ...state,
                tokenDefinitions: {},
                wallet: {
                    ...state.wallet,
                    accounts: [eligibleBtc, eligibleEth],
                    trading: {
                        ...state.wallet.trading,
                        exchange: {
                            ...state.wallet.trading.exchange,
                            tradingAccountKey: eligibleBtc.key,
                        },
                    },
                },
            };
        });

        it('should ignore leftover prefilled cryptoId after prefilled.key is cleared', () => {
            formState.wallet.trading.prefilledFromAccount = {
                key: undefined,
                cryptoId: 'ethereum' as CryptoId,
            };

            expect(selectTradingFormCryptoId(formState, 'exchange')).toBe('bitcoin');
        });

        it('should use prefilled cryptoId when prefilled.key matches the form account', () => {
            formState.wallet.trading.exchange.tradingAccountKey = eligibleEth.key;
            formState.wallet.trading.prefilledFromAccount = {
                key: eligibleEth.key,
                cryptoId: 'ethereum' as CryptoId,
            };

            expect(selectTradingFormCryptoId(formState, 'exchange')).toBe('ethereum');
        });

        it('should use the default USDT for an exchange ETH account without prefill', () => {
            formState.wallet.trading.exchange.tradingAccountKey = eligibleEth.key;
            formState.wallet.trading.prefilledFromAccount = { key: undefined, cryptoId: undefined };

            expect(selectTradingFormCryptoId(formState, 'exchange')).toBe(
                TRADING_EXCHANGE_DEFAULT_SEND_CRYPTO_ID,
            );
        });
    });

    describe('default preselected assets', () => {
        const createAccount = (symbol: string, descriptor: string, balance: string) =>
            mockWalletAccount({
                symbol: asNetworkSymbol(symbol),
                descriptor: asAccountDescriptor(descriptor),
                deviceState: accountBtc.deviceState as StaticSessionId,
                balance,
                formattedBalance: balance,
                tokens: [],
            });

        const emptyBtc = createAccount('btc', 'btcEmpty', '0');
        const fundedBtc = createAccount('btc', 'btcFunded', '1000');
        const emptyEth = createAccount('eth', 'ethEmpty', '0');
        const fundedEth = createAccount('eth', 'ethFunded', '1000');
        const fundedLtc = createAccount('ltc', 'ltcFunded', '1000');

        const getFormState = (accounts: Account[]): TradingFormAccountRootState => ({
            ...state,
            tokenDefinitions: {},
            wallet: {
                ...state.wallet,
                accounts,
                trading: {
                    ...state.wallet.trading,
                    buy: { ...state.wallet.trading.buy, tradingAccountKey: undefined },
                    sell: { ...state.wallet.trading.sell, tradingAccountKey: undefined },
                    exchange: { ...state.wallet.trading.exchange, tradingAccountKey: undefined },
                    prefilledFromAccount: { key: undefined, cryptoId: undefined },
                },
            },
        });

        it.each<[string, TradingType, Account[], Account | undefined, CryptoId | undefined]>([
            [
                'buy: BTC account even if not first',
                'buy',
                [fundedEth, emptyBtc],
                emptyBtc,
                'bitcoin' as CryptoId,
            ],
            [
                'buy: first account without a BTC account',
                'buy',
                [fundedEth, fundedLtc],
                fundedEth,
                'ethereum' as CryptoId,
            ],
            [
                'sell: BTC account with zero balance',
                'sell',
                [fundedLtc, emptyBtc],
                emptyBtc,
                'bitcoin' as CryptoId,
            ],
            [
                'sell: funded BTC account first',
                'sell',
                [emptyBtc, fundedBtc],
                fundedBtc,
                'bitcoin' as CryptoId,
            ],
            [
                'sell: nothing without a BTC account',
                'sell',
                [fundedEth, fundedLtc],
                undefined,
                undefined,
            ],
            [
                'exchange: ETH account with zero balance',
                'exchange',
                [fundedBtc, emptyEth],
                emptyEth,
                TRADING_EXCHANGE_DEFAULT_SEND_CRYPTO_ID,
            ],
            [
                'exchange: funded ETH account first',
                'exchange',
                [emptyEth, fundedEth],
                fundedEth,
                TRADING_EXCHANGE_DEFAULT_SEND_CRYPTO_ID,
            ],
            [
                'exchange: nothing without an ETH account',
                'exchange',
                [fundedBtc, fundedLtc],
                undefined,
                undefined,
            ],
        ])(
            'should preselect %s',
            (_title, tradingType, accounts, expectedAccount, expectedCryptoId) => {
                const formState = getFormState(accounts);

                expect(selectTradingFormAccount(formState, tradingType)?.key).toBe(
                    expectedAccount?.key,
                );
                expect(selectTradingFormCryptoId(formState, tradingType)).toBe(expectedCryptoId);
            },
        );

        it('should keep the stored default account stable once synced', () => {
            const formState = getFormState([fundedBtc, emptyEth]);
            formState.wallet.trading.exchange.tradingAccountKey = emptyEth.key;

            expect(selectTradingFormAccount(formState, 'exchange')?.key).toBe(emptyEth.key);
            expect(selectTradingFormCryptoId(formState, 'exchange')).toBe(
                TRADING_EXCHANGE_DEFAULT_SEND_CRYPTO_ID,
            );
        });

        it('should prefer the prefilled account over the default', () => {
            const formState = getFormState([fundedBtc, fundedEth, fundedLtc]);
            formState.wallet.trading.prefilledFromAccount = {
                key: fundedLtc.key,
                cryptoId: 'litecoin' as CryptoId,
            };

            expect(selectTradingFormAccount(formState, 'sell')?.key).toBe(fundedLtc.key);
            expect(selectTradingFormCryptoId(formState, 'sell')).toBe('litecoin');
        });

        it('should keep the native asset of a prefilled ETH account after the prefill key is cleared', () => {
            const formState = getFormState([fundedBtc, fundedEth]);
            formState.wallet.trading.exchange.tradingAccountKey = fundedEth.key;
            formState.wallet.trading.prefilledFromAccount = {
                key: undefined,
                cryptoId: 'ethereum' as CryptoId,
            };

            expect(selectTradingFormCryptoId(formState, 'exchange')).toBe('ethereum');
        });
    });

    describe('selectTradingActiveSection', () => {
        it('should return stable activeSection ', () => {
            expect(selectTradingActiveSection(state)).toEqual('sell');
        });
    });

    it('selectTradingComposedTransactionInfo should return composed and selectedFee information', () => {
        expect(selectTradingComposedTransactionInfo(state)).toEqual({
            composed: {
                feePerByte: '1',
            },
            selectedFee: 'normal',
        });
    });

    const gaslessQuote = {
        orderId: 'test-order',
        exchange: '1inchfusion',
        isDex: true,
        signData: {
            type: 'eip712-typed-data' as const,
            data: { primaryType: 'Order' },
        },
    } as unknown as ExchangeTrade;

    describe('selectTradingExchangeQuoteToEstimate', () => {
        const offer: ExchangeTrade = {
            exchange: 'lifi',
            isDex: true,
            dexTx: { from: '0xUser', to: '0xRouter', data: '0xswap', value: '1' },
        };

        const createdTrade: ExchangeTrade = {
            exchange: 'lifi',
            isDex: true,
            dexTx: { from: '0xUser', to: '0xToken', data: '0xapproval', value: '0' },
        };

        const stateWithOfferAndTrade = {
            wallet: {
                trading: {
                    exchange: { quotes: [offer], selectedQuote: createdTrade },
                },
            },
        } as TradingRootState;

        const formValues = { provider: 'lifi', exchangeType: TRADING_EXCHANGE_FORM_DEX } as const;

        it('should return the offer selected in the form for a native send', () => {
            expect(
                selectTradingExchangeQuoteToEstimate(stateWithOfferAndTrade, {
                    ...formValues,
                    sendCryptoId: 'ethereum' as CryptoId,
                }),
            ).toBe(offer);
        });

        it('should return the created trade for a token send, which is where its approval calldata lives', () => {
            expect(
                selectTradingExchangeQuoteToEstimate(stateWithOfferAndTrade, {
                    ...formValues,
                    sendCryptoId:
                        'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId,
                }),
            ).toBe(createdTrade);
        });

        it('should return the gasless offer selected in the form for a token send before a trade is created', () => {
            const stateWithGaslessOffer = {
                wallet: {
                    trading: {
                        exchange: { quotes: [gaslessQuote], selectedQuote: undefined },
                    },
                },
            } as TradingRootState;

            expect(
                selectTradingExchangeQuoteToEstimate(stateWithGaslessOffer, {
                    provider: '1inchfusion',
                    exchangeType: TRADING_EXCHANGE_FORM_DEX,
                    sendCryptoId:
                        'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId,
                }),
            ).toBe(gaslessQuote);
        });

        it('should return the CEX offer selected in the form for a token send with a leftover created DEX trade', () => {
            const cexOffer: ExchangeTrade = { exchange: 'changelly', isDex: false };
            const stateWithLeftoverTrade = {
                wallet: {
                    trading: {
                        exchange: { quotes: [cexOffer], selectedQuote: createdTrade },
                    },
                },
            } as TradingRootState;

            expect(
                selectTradingExchangeQuoteToEstimate(stateWithLeftoverTrade, {
                    provider: 'changelly',
                    exchangeType: TRADING_EXCHANGE_FORM_CEX,
                    sendCryptoId:
                        'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId,
                }),
            ).toBe(cexOffer);
        });
    });

    describe('selectTradingDisplayComposedFee', () => {
        it.each([
            ['return the composed fee for a regular quote', { fee: '12345' }, undefined, '12345'],
            [
                'return the burned fee over the Tron fee limit',
                { fee: '6500000', burnedFee: '0' },
                undefined,
                '0',
            ],
            ['return undefined when there is no composed fee', undefined, undefined, undefined],
            ['return "0" for an EIP-712-signed (gasless) quote', undefined, gaslessQuote, '0'],
        ] as [
            string,
            { fee: string; burnedFee?: string } | undefined,
            ExchangeTrade | undefined,
            string | undefined,
        ][])('should %s', (_title, composed, quote, expected) => {
            state.wallet.trading.composedTransactionInfo.composed = composed as any;

            expect(selectTradingDisplayComposedFee(state, quote)).toBe(expected);
        });
    });

    describe('selectIsTradingNetworkFeeMissing', () => {
        it.each([
            ['false when the composed fee is present', { fee: '12345' }, undefined, false],
            ['true when the composed fee is undefined', undefined, undefined, true],
            ['true when the composed fee is an empty string', { fee: '' }, undefined, true],
            [
                'false for an EIP-712-signed (gasless) quote even without a composed fee',
                undefined,
                gaslessQuote,
                false,
            ],
        ] as [string, { fee: string } | undefined, ExchangeTrade | undefined, boolean][])(
            'should be %s',
            (_title, composed, quote, expected) => {
                state.wallet.trading.composedTransactionInfo.composed = composed as any;

                expect(selectIsTradingNetworkFeeMissing(state, quote)).toBe(expected);
            },
        );
    });

    describe('selectTradingAccountAccordingActiveSection', () => {
        it('should return correct account for buy according to tradingAccountKey', () => {
            expect(
                selectTradingAccountAccordingActiveSection(
                    state,
                    'buy',
                    state.wallet.selectedAccount,
                ),
            ).toEqual(
                state.wallet.accounts.find(
                    account => account.key === state.wallet.trading.buy.tradingAccountKey,
                ),
            );
        });

        it('should return correct account for exchange according to tradingAccountKey', () => {
            expect(
                selectTradingAccountAccordingActiveSection(
                    state,
                    'exchange',
                    state.wallet.selectedAccount,
                ),
            ).toEqual(
                state.wallet.accounts.find(
                    account => account.key === state.wallet.trading.exchange.tradingAccountKey,
                ),
            );
        });

        it('should return correct account for sell according to tradingAccountKey', () => {
            expect(
                selectTradingAccountAccordingActiveSection(
                    state,
                    'sell',
                    state.wallet.selectedAccount,
                ),
            ).toEqual(
                state.wallet.accounts.find(
                    account => account.key === state.wallet.trading.sell.tradingAccountKey,
                ),
            );
        });
    });

    describe('selectValidTradingBuyQuotes', () => {
        beforeEach(() => {
            state.wallet.trading.buy.quotes = [
                {
                    fiatStringAmount: '10',
                    fiatCurrency: 'EUR',
                    receiveCurrency: 'bitcoin' as CryptoId,
                    receiveStringAmount: '0.0005',
                    rate: 20000,
                    paymentMethod: 'eps',
                    quoteId: 'quoteId1',
                },
                {
                    fiatStringAmount: '10',
                    fiatCurrency: 'EUR',
                    receiveCurrency: 'bitcoin' as CryptoId,
                    receiveStringAmount: '0.0005',
                    rate: 0,
                    paymentMethod: 'eps',
                    quoteId: 'quoteId2',
                },
                {
                    fiatStringAmount: '10',
                    fiatCurrency: 'EUR',
                    receiveCurrency: 'bitcoin' as CryptoId,
                    receiveStringAmount: '0.0005',
                    paymentMethod: 'eps',
                    quoteId: 'quoteId2',
                },
            ];
        });

        it('should return only quotes with non-zero rate', () => {
            const validQuotes = selectValidTradingBuyQuotes(state);

            expect(validQuotes).toEqual([state.wallet.trading.buy.quotes[0]]);
        });

        it('should be stable', () => {
            expect(selectValidTradingBuyQuotes(state)).toBe(selectValidTradingBuyQuotes(state));
        });
    });

    describe('selectValidTradingSellQuotes', () => {
        beforeEach(() => {
            const quoteDraft = state.wallet.trading.sell.quotes[0];

            state.wallet.trading.sell.quotes = [
                {
                    ...quoteDraft,
                    rate: 20000,
                    orderId: 'orderId1',
                },
                {
                    ...quoteDraft,
                    rate: 0,
                    orderId: 'orderId2',
                },
                {
                    ...quoteDraft,
                    rate: undefined,
                    orderId: 'orderId3',
                },
            ];
        });

        it('should return only quotes with non-zero rate', () => {
            const validQuotes = selectValidTradingSellQuotes(state);

            expect(validQuotes).toEqual([state.wallet.trading.sell.quotes[0]]);
        });

        it('should be stable', () => {
            expect(selectValidTradingSellQuotes(state)).toBe(selectValidTradingSellQuotes(state));
        });
    });

    describe('selectTradingBuyPaymentMethods', () => {
        it('should map each quote to a payment method option', () => {
            state.wallet.trading.buy.quotes = [
                {
                    fiatStringAmount: '10',
                    fiatCurrency: 'EUR',
                    receiveCurrency: 'bitcoin' as CryptoId,
                    receiveStringAmount: '5',
                    rate: 2,
                    paymentMethod: 'creditCard',
                    paymentMethodName: 'Credit Card',
                    quoteId: 'quoteId1',
                },
            ];

            expect(selectTradingBuyPaymentMethods(state)).toEqual([
                { value: 'creditCard', label: 'Credit Card' },
            ]);
        });
    });

    describe('selectTradingBuyQuotesPerPaymentMethod', () => {
        const buildBuyQuote = (overrides: Partial<BuyTrade>): BuyTrade => ({
            fiatStringAmount: '10',
            fiatCurrency: 'EUR',
            receiveCurrency: 'bitcoin' as CryptoId,
            receiveStringAmount: '5',
            rate: 2,
            paymentMethod: 'creditCard',
            paymentMethodName: 'Credit Card',
            quoteId: 'quoteId1',
            ...overrides,
        });

        it('should keep the best quote per payment method', () => {
            state.wallet.trading.buy.quotes = [
                buildBuyQuote({ quoteId: 'card-best' }),
                buildBuyQuote({ quoteId: 'card-worse' }),
                buildBuyQuote({
                    quoteId: 'bank',
                    paymentMethod: 'bankTransfer',
                    paymentMethodName: 'Bank Transfer',
                }),
            ];

            expect(
                selectTradingBuyQuotesPerPaymentMethod(state).map(quote => quote.quoteId),
            ).toEqual(['card-best', 'bank']);
        });

        it('should ignore quotes with an invalid rate', () => {
            state.wallet.trading.buy.quotes = [
                buildBuyQuote({ paymentMethod: 'creditCard', rate: 0 }),
                buildBuyQuote({
                    paymentMethod: 'bankTransfer',
                    paymentMethodName: 'Bank Transfer',
                    rate: 1,
                }),
            ];

            expect(
                selectTradingBuyQuotesPerPaymentMethod(state).map(quote => quote.paymentMethod),
            ).toEqual(['bankTransfer']);
        });

        it('should return an empty array when no quote is valid', () => {
            state.wallet.trading.buy.quotes = [buildBuyQuote({ rate: 0 })];

            expect(selectTradingBuyQuotesPerPaymentMethod(state)).toEqual([]);
        });

        it('should be stable', () => {
            state.wallet.trading.buy.quotes = [buildBuyQuote({})];

            expect(selectTradingBuyQuotesPerPaymentMethod(state)).toBe(
                selectTradingBuyQuotesPerPaymentMethod(state),
            );
        });
    });

    describe('selectTradingSellPaymentMethods', () => {
        it('should map each quote to a payment method option', () => {
            const quoteDraft = state.wallet.trading.sell.quotes[0];
            state.wallet.trading.sell.quotes = [
                {
                    ...quoteDraft,
                    rate: 20000,
                    orderId: 'orderId1',
                    fiatCurrency: 'EUR',
                    paymentMethod: 'creditCard',
                    paymentMethodName: 'Credit Card',
                    fiatStringAmount: '100',
                },
            ];

            expect(selectTradingSellPaymentMethods(state)).toEqual([
                { value: 'creditCard', label: 'Credit Card' },
            ]);
        });
    });

    describe('selectTradingSellQuotesPerPaymentMethod', () => {
        it('should keep the best quote per payment method', () => {
            const quoteDraft = {
                ...state.wallet.trading.sell.quotes[0],
                paymentMethodName: 'Credit Card',
            };
            state.wallet.trading.sell.quotes = [
                { ...quoteDraft, orderId: 'card-best', paymentMethod: 'creditCard', rate: 2 },
                { ...quoteDraft, orderId: 'card-worse', paymentMethod: 'creditCard', rate: 1 },
                {
                    ...quoteDraft,
                    orderId: 'bank',
                    paymentMethod: 'bankTransfer',
                    paymentMethodName: 'Bank Transfer',
                    rate: 3,
                },
            ];

            expect(
                selectTradingSellQuotesPerPaymentMethod(state).map(quote => quote.orderId),
            ).toEqual(['bank', 'card-best']);
        });

        it('should ignore quotes with an invalid rate', () => {
            const quoteDraft = {
                ...state.wallet.trading.sell.quotes[0],
                paymentMethodName: 'Credit Card',
            };
            state.wallet.trading.sell.quotes = [
                { ...quoteDraft, orderId: 'card', paymentMethod: 'creditCard', rate: 0 },
                {
                    ...quoteDraft,
                    orderId: 'bank',
                    paymentMethod: 'bankTransfer',
                    paymentMethodName: 'Bank Transfer',
                    rate: 1,
                },
            ];

            expect(
                selectTradingSellQuotesPerPaymentMethod(state).map(quote => quote.paymentMethod),
            ).toEqual(['bankTransfer']);
        });

        it('should be stable', () => {
            expect(selectTradingSellQuotesPerPaymentMethod(state)).toBe(
                selectTradingSellQuotesPerPaymentMethod(state),
            );
        });
    });

    it('selectTradingSellAmountLimits should return correct data', () => {
        state.wallet.trading.sell.amountLimits = {
            currency: 'ETH',
            minFiat: '20',
            maxFiat: '2000',
        };

        expect(selectTradingSellAmountLimits(state)).toEqual(
            state.wallet.trading.sell.amountLimits,
        );
    });

    describe('selectTradingSellQuotesByPaymentMethod', () => {
        it('should filter quotes by payment method and ignore quote errors', () => {
            state.wallet.trading.sell.quotes = [
                {
                    ...state.wallet.trading.sell.quotes[0],
                    orderId: 'orderId-sell-fixed-1',
                    paymentMethod: 'creditCard',
                },
                {
                    ...state.wallet.trading.sell.quotes[1],
                    orderId: 'orderId-sell-fixed-2',
                    paymentMethod: 'creditCard',
                    error: 'Quote unavailable',
                },
                {
                    ...state.wallet.trading.sell.quotes[0],
                    orderId: 'orderId-sell-fixed-3',
                    paymentMethod: 'bankTransfer',
                },
            ];

            expect(selectTradingSellQuotesByPaymentMethod(state, 'creditCard')).toEqual([
                state.wallet.trading.sell.quotes[0],
            ]);
        });

        it('should be stable', () => {
            expect(selectTradingSellQuotesByPaymentMethod(state, 'creditCard')).toBe(
                selectTradingSellQuotesByPaymentMethod(state, 'creditCard'),
            );
        });
    });

    describe('selectTradingSellOfferQuotes', () => {
        it('should deduplicate quotes of the selected payment method by provider', () => {
            state.wallet.trading.sell.quotes = [
                {
                    ...state.wallet.trading.sell.quotes[0],
                    orderId: 'orderId-sell-offer-1',
                    paymentMethod: 'creditCard',
                    exchange: 'banxa-sell',
                },
                {
                    ...state.wallet.trading.sell.quotes[0],
                    orderId: 'orderId-sell-offer-2',
                    paymentMethod: 'creditCard',
                    exchange: 'banxa-sell',
                },
                {
                    ...state.wallet.trading.sell.quotes[0],
                    orderId: 'orderId-sell-offer-3',
                    paymentMethod: 'creditCard',
                    exchange: 'moonpay-sell',
                },
            ];

            expect(selectTradingSellOfferQuotes(state, 'creditCard')).toEqual([
                state.wallet.trading.sell.quotes[1],
                state.wallet.trading.sell.quotes[2],
            ]);
        });

        it('should be stable', () => {
            expect(selectTradingSellOfferQuotes(state, 'creditCard')).toBe(
                selectTradingSellOfferQuotes(state, 'creditCard'),
            );
        });
    });

    describe('bestSellQuotePerPaymentMethodProjection', () => {
        it('should return the first valid quote for each payment method sorted by rate', () => {
            expect(
                bestSellQuotePerPaymentMethodProjection(state.wallet.trading.sell.quotes),
            ).toEqual([
                expect.objectContaining({ paymentMethod: 'bankTransfer' }),
                expect.objectContaining({ paymentMethod: 'creditCard' }),
            ]);
        });
    });

    describe('selectIsTradingBuyFullyLoaded', () => {
        it('should be false when trading info is empty', () => {
            state.wallet.trading.info = {};

            expect(selectIsTradingBuyFullyLoaded(state)).toBe(false);
        });

        it('should be false when trading buyInfo is empty', () => {
            state.wallet.trading.buy.buyInfo = undefined;

            expect(selectIsTradingBuyFullyLoaded(state)).toBe(false);
        });

        it('should be false when providers info is empty', () => {
            state.wallet.trading.buy.buyInfo!.providerInfos = {};
            state.wallet.trading.buy.buyInfo!.buyInfo.providers = [];

            expect(selectIsTradingBuyFullyLoaded(state)).toBe(false);
        });

        it('should be true otherwise', () => {
            expect(selectIsTradingBuyFullyLoaded(state)).toBe(true);
        });
    });

    describe('selectIsTradingExchangeFullyLoaded', () => {
        it('should be false when trading info is empty', () => {
            state.wallet.trading.exchange = {
                ...initialState.exchange,
                exchangeInfo: {
                    providerInfos: {},
                    buyCryptoIds: [],
                    sellCryptoIds: [],
                },
            };

            expect(selectIsTradingExchangeFullyLoaded(state)).toBe(false);
        });

        it('should be false when trading exchangeInfo is empty', () => {
            state.wallet.trading.exchange.exchangeInfo = undefined;

            expect(selectIsTradingExchangeFullyLoaded(state)).toBe(false);
        });

        it('should be false when providers info is empty', () => {
            state.wallet.trading.exchange.exchangeInfo!.providerInfos = {};

            expect(selectIsTradingExchangeFullyLoaded(state)).toBe(false);
        });

        it('should be true otherwise', () => {
            expect(selectIsTradingExchangeFullyLoaded(state)).toBe(true);
        });
    });

    describe('selectIsTradingSellFullyLoaded', () => {
        it('should be false when trading info is empty', () => {
            state.wallet.trading.info = {};

            expect(selectIsTradingSellFullyLoaded(state)).toBe(false);
        });

        it('should be false when trading sellInfo is empty', () => {
            state.wallet.trading.sell.sellInfo = undefined;

            expect(selectIsTradingSellFullyLoaded(state)).toBe(false);
        });

        it('should be false when providers info is empty', () => {
            state.wallet.trading.sell.sellInfo!.providerInfos = {};

            expect(selectIsTradingSellFullyLoaded(state)).toBe(false);
        });

        it('should be true otherwise', () => {
            expect(selectIsTradingSellFullyLoaded(state)).toBe(true);
        });
    });

    describe('selectTradingSellQuotes', () => {
        it('should return quotes from trading sell state', () => {
            expect(selectTradingSellQuotes(state)).toBe(state.wallet.trading.sell.quotes);
        });
    });

    describe('selectTradingQuotesByType', () => {
        it('should return buy quotes for buy type', () => {
            expect(selectTradingQuotesByType(state, 'buy')).toBe(state.wallet.trading.buy.quotes);
        });

        it('should return sell quotes for sell type', () => {
            expect(selectTradingQuotesByType(state, 'sell')).toBe(state.wallet.trading.sell.quotes);
        });

        it('should return exchange quotes for exchange type', () => {
            expect(selectTradingQuotesByType(state, 'exchange')).toBe(
                state.wallet.trading.exchange.quotes,
            );
        });
    });

    describe('selectTradingPaymentMethodsByType', () => {
        it('should return buy payment methods for buy type', () => {
            state.wallet.trading.buy.quotes = [
                {
                    fiatStringAmount: '10',
                    fiatCurrency: 'EUR',
                    receiveCurrency: 'bitcoin' as CryptoId,
                    receiveStringAmount: '5',
                    rate: 2,
                    paymentMethod: 'creditCard',
                    paymentMethodName: 'Credit Card',
                    quoteId: 'quoteId1',
                },
            ];

            expect(selectTradingPaymentMethodsByType(state, 'buy')).toEqual([
                { value: 'creditCard', label: 'Credit Card' },
            ]);
        });

        it('should return sell payment methods for sell type', () => {
            expect(selectTradingPaymentMethodsByType(state, 'sell')).toEqual(
                selectTradingSellPaymentMethods(state),
            );
        });

        it('should return an empty array for exchange type', () => {
            expect(selectTradingPaymentMethodsByType(state, 'exchange')).toEqual([]);
        });
    });

    describe('selectTradingSelectedPaymentMethodByType', () => {
        beforeEach(() => {
            state.wallet.trading.buy.quotes = [
                {
                    fiatStringAmount: '10',
                    fiatCurrency: 'EUR',
                    receiveCurrency: 'bitcoin' as CryptoId,
                    receiveStringAmount: '5',
                    rate: 2,
                    paymentMethod: 'creditCard',
                    paymentMethodName: 'Credit Card',
                    quoteId: 'quoteId1',
                },
                {
                    fiatStringAmount: '10',
                    fiatCurrency: 'EUR',
                    receiveCurrency: 'bitcoin' as CryptoId,
                    receiveStringAmount: '5',
                    rate: 2,
                    paymentMethod: 'bankTransfer',
                    paymentMethodName: 'Bank Transfer',
                    quoteId: 'quoteId2',
                },
            ];
        });

        it('should return the option matching the selected payment method', () => {
            expect(selectTradingSelectedPaymentMethodByType(state, 'buy', 'bankTransfer')).toEqual({
                value: 'bankTransfer',
                label: 'Bank Transfer',
            });
        });

        it('should fall back to the first option when the selected method is not available', () => {
            expect(selectTradingSelectedPaymentMethodByType(state, 'buy', 'applePay')).toEqual({
                value: 'creditCard',
                label: 'Credit Card',
            });
        });

        it('should fall back to the first option when no method is selected', () => {
            expect(selectTradingSelectedPaymentMethodByType(state, 'buy', undefined)).toEqual({
                value: 'creditCard',
                label: 'Credit Card',
            });
        });

        it('should return undefined when there are no payment methods', () => {
            expect(
                selectTradingSelectedPaymentMethodByType(state, 'exchange', 'creditCard'),
            ).toBeUndefined();
        });
    });

    describe('selectTradingQuotesPerPaymentMethodByType', () => {
        it('should return buy quotes per payment method for buy type', () => {
            expect(selectTradingQuotesPerPaymentMethodByType(state, 'buy')).toEqual(
                selectTradingBuyQuotesPerPaymentMethod(state),
            );
        });

        it('should return sell quotes per payment method for sell type', () => {
            expect(selectTradingQuotesPerPaymentMethodByType(state, 'sell')).toEqual(
                selectTradingSellQuotesPerPaymentMethod(state),
            );
        });

        it('should return an empty array for exchange type', () => {
            expect(selectTradingQuotesPerPaymentMethodByType(state, 'exchange')).toEqual([]);
        });
    });

    describe('selectTradingProvidersByTradeType', () => {
        it.each([
            ['buy', () => state.wallet.trading.buy.buyInfo?.providerInfos],
            ['exchange', () => state.wallet.trading.exchange.exchangeInfo?.providerInfos],
            ['sell', () => state.wallet.trading.sell.sellInfo?.providerInfos],
        ] as [TradingType, () => unknown][])(
            'should return the providers for %s',
            (type, expected) => {
                expect(selectTradingProvidersByTradeType(state, type)).toEqual(expected());
            },
        );

        it('should throw an error for an invalid trade type', () => {
            expect(() =>
                selectTradingProvidersByTradeType(state, 'invalid' as TradingType),
            ).toThrow('Unreachable case: ["invalid"]');
        });
    });

    describe('selectTradingSupportedFiatCurrenciesByTradeType', () => {
        it('should return the supported fiat currencies for buy', () => {
            expect(selectTradingSupportedFiatCurrenciesByTradeType(state, 'buy')).toEqual(
                new Set(['usd', 'eur', 'czk']),
            );
        });

        it('should return the supported fiat currencies for sell', () => {
            expect(selectTradingSupportedFiatCurrenciesByTradeType(state, 'sell')).toEqual(
                new Set(['usd', 'eur', 'czk']),
            );
        });

        it('should return undefined for exchange', () => {
            expect(
                selectTradingSupportedFiatCurrenciesByTradeType(state, 'exchange'),
            ).toBeUndefined();
        });

        it('should throw an error for an invalid trade type', () => {
            expect(() =>
                selectTradingSupportedFiatCurrenciesByTradeType(state, 'invalid' as TradingType),
            ).toThrow('Unreachable case: ["invalid"]');
        });
    });

    describe('selectTradingProviderByNameAndTradeType', () => {
        it('should return the correct provider for buy trade type', () => {
            const providerName = 'provider1';
            state.wallet.trading.buy.buyInfo = {
                ...state.wallet.trading.buy.buyInfo,
                providerInfos: {
                    [providerName]: { name: providerName },
                },
            } as unknown as BuyInfo;

            const result = selectTradingProviderByNameAndTradeType(state, providerName, 'buy');
            expect(result).toEqual({ name: providerName });
        });

        it('should return the correct provider for exchange trade type', () => {
            const providerName = 'provider2';
            state.wallet.trading.exchange.exchangeInfo = {
                ...state.wallet.trading.exchange.exchangeInfo,
                providerInfos: {
                    [providerName]: { name: providerName },
                },
            } as unknown as ExchangeInfo;

            const result = selectTradingProviderByNameAndTradeType(state, providerName, 'exchange');
            expect(result).toEqual({ name: providerName });
        });

        it('should return the correct provider for sell trade type', () => {
            const providerName = 'provider3';
            state.wallet.trading.sell.sellInfo = {
                ...state.wallet.trading.sell.sellInfo,
                providerInfos: {
                    [providerName]: { name: providerName },
                },
            } as unknown as SellInfo;

            const result = selectTradingProviderByNameAndTradeType(state, providerName, 'sell');
            expect(result).toEqual({ name: providerName });
        });

        it('should return undefined if provider name is not provided', () => {
            const result = selectTradingProviderByNameAndTradeType(state, undefined, 'buy');
            expect(result).toBeUndefined();
        });

        it('should return undefined if provider is not found', () => {
            const result = selectTradingProviderByNameAndTradeType(state, 'nonexistent', 'buy');
            expect(result).toBeUndefined();
        });

        it('should throw an error for an invalid trade type', () => {
            expect(() =>
                selectTradingProviderByNameAndTradeType(state, 'provider1', 'invalid' as any),
            ).toThrow('Unreachable case: ["invalid"]');
        });
    });

    describe('selectTradingSupportedSymbols', () => {
        const supportedSymbols = [
            'bitcoin',
            'ethereum',
            'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
            'base--0x0000000000000000000000000000000000000000',
        ];

        it('should return supported symbols for buy', () => {
            expect(selectTradingSupportedSymbols(state, 'buy')).toEqual(supportedSymbols);
        });

        it('should return supported symbols for sell', () => {
            expect(selectTradingSupportedSymbols(state, 'sell')).toEqual(supportedSymbols);
        });

        it('should return supported symbols for exchange', () => {
            expect(selectTradingSupportedSymbols(state, 'exchange')).toEqual(supportedSymbols);
        });
    });

    describe('selectTradingBuyReceiveAccount', () => {
        it('should return account for receiveAccountKey', () => {
            state.wallet.trading.buy.receiveAccountKey = accountBtc.key;

            expect(selectTradingBuyReceiveAccount(state)).toBe(accountBtc);
        });

        it('should return undefined when receiveAccountKey is not set', () => {
            state.wallet.trading.buy.receiveAccountKey = undefined;

            expect(selectTradingBuyReceiveAccount(state)).toBeUndefined();
        });

        it('should be stable', () => {
            state.wallet.trading.buy.receiveAccountKey = accountBtc.key;

            expect(selectTradingBuyReceiveAccount(state)).toBe(
                selectTradingBuyReceiveAccount(state),
            );
        });
    });

    describe('selectTradingAccountKeyByTradeType', () => {
        it('should return exchange account key for exchange trade type', () => {
            const result = selectTradingAccountKeyByTradeType(state, 'exchange');
            expect(result).toBe(accountEth.key);
        });

        it('should return sell account key for sell trade type', () => {
            const result = selectTradingAccountKeyByTradeType(state, 'sell');
            expect(result).toBe(accountBtc.key);
        });

        it('should return buy account key for buy trade type', () => {
            const result = selectTradingAccountKeyByTradeType(state, 'buy');
            expect(result).toBe(accountBtc.key);
        });

        it('should return undefined when exchange account key is not set', () => {
            state.wallet.trading.exchange.tradingAccountKey = undefined;

            const result = selectTradingAccountKeyByTradeType(state, 'exchange');
            expect(result).toBeUndefined();
        });

        it('should return undefined when sell account key is not set', () => {
            state.wallet.trading.sell.tradingAccountKey = undefined;

            const result = selectTradingAccountKeyByTradeType(state, 'sell');
            expect(result).toBeUndefined();
        });

        it('should return undefined when buy account key is not set', () => {
            state.wallet.trading.buy.tradingAccountKey = undefined;

            const result = selectTradingAccountKeyByTradeType(state, 'buy');
            expect(result).toBeUndefined();
        });

        it('should be stable for same trade type', () => {
            const first = selectTradingAccountKeyByTradeType(state, 'exchange');
            const second = selectTradingAccountKeyByTradeType(state, 'exchange');

            expect(first).toBe(second);
        });
    });

    describe('selectTradingBuyLastErrorMessage', () => {
        it('should return lastErrorMessage from buy state', () => {
            state.wallet.trading.buy.lastErrorMessage = 'Buy error message';
            expect(selectTradingBuyLastErrorMessage(state)).toBe('Buy error message');
        });
    });

    describe('selectTradingSellLastErrorMessage', () => {
        it('should return lastErrorMessage from sell state', () => {
            state.wallet.trading.sell.lastErrorMessage = 'Sell error message';
            expect(selectTradingSellLastErrorMessage(state)).toBe('Sell error message');
        });
    });

    describe('selectTradingExchangeLastErrorMessage', () => {
        it('should return lastErrorMessage from exchange state', () => {
            state.wallet.trading.exchange.lastErrorMessage = 'Exchange error message';
            expect(selectTradingExchangeLastErrorMessage(state)).toBe('Exchange error message');
        });
    });

    describe('selectTradingLastErrorMessageByTradeType', () => {
        beforeEach(() => {
            state.wallet.trading.buy.lastErrorMessage = 'Buy error message';
            state.wallet.trading.sell.lastErrorMessage = 'Sell error message';
            state.wallet.trading.exchange.lastErrorMessage = 'Exchange error message';
        });

        it.each<[TradingType, string]>([
            ['buy', 'Buy error message'],
            ['sell', 'Sell error message'],
            ['exchange', 'Exchange error message'],
        ])('should return lastErrorMessage for %s', (tradeType, expectedMessage) => {
            const result = selectTradingLastErrorMessageByTradeType(state, tradeType);

            expect(result).toBe(expectedMessage);
        });
    });

    describe('selectTradingProviderMetadata', () => {
        it('should return currentProviderMetadata from state', () => {
            const providerMetadata = getProviderMetadataFixture('changenow');
            state.wallet.trading.currentProviderMetadata = providerMetadata;

            const result = selectTradingProviderMetadata(state);

            expect(result).toEqual(providerMetadata);
        });

        it('should return undefined when currentProviderMetadata is not set', () => {
            state.wallet.trading.currentProviderMetadata = undefined;

            const result = selectTradingProviderMetadata(state);

            expect(result).toBeUndefined();
        });
    });

    describe('selectTradingIsSlip24Allowed', () => {
        beforeEach(() => {
            if (state.device.selectedDevice) {
                state.device.selectedDevice.unavailableCapabilities = undefined;
            }
        });

        it('should return false when account is undefined', () => {
            expect(selectTradingIsSlip24Allowed(state, undefined, true)).toBe(false);
        });

        it('should return false when isSlip24Active is false', () => {
            expect(selectTradingIsSlip24Allowed(state, accountBtc as any, false)).toBe(false);
        });

        it('should return false when firmware has slip24 in unavailableCapabilities', () => {
            if (state.device.selectedDevice) {
                state.device.selectedDevice.unavailableCapabilities = { slip24: 'no-support' };
            }
            expect(selectTradingIsSlip24Allowed(state, accountBtc as any, true)).toBe(false);
        });

        it('should return false when firmware version is older than the minimum', () => {
            if (state.device.selectedDevice?.features) {
                state.device.selectedDevice.features.minor_version = 12;
                state.device.selectedDevice.features.patch_version = 4;
            }
            expect(selectTradingIsSlip24Allowed(state, accountBtc as any, true)).toBe(false);
        });

        it('should return false when firmware version is unknown', () => {
            if (state.device.selectedDevice) {
                state.device.selectedDevice.features = undefined;
            }
            expect(selectTradingIsSlip24Allowed(state, accountBtc as any, true)).toBe(false);
        });

        it.each(TRADING_SLIP24_SUPPORTED_NETWORK_TYPES)(
            'should return true for %s network when firmware supports slip24',
            networkType => {
                const account = {
                    ...accountBtc,
                    networkType,
                };

                expect(selectTradingIsSlip24Allowed(state, account as any, true)).toBe(true);
            },
        );

        it.each(['cardano', 'stellar', 'tron'])(
            'should return false for unsupported %s network even when firmware supports slip24',
            networkType => {
                const unsupportedNetworkAccount = {
                    ...accountBtc,
                    networkType,
                };
                expect(
                    selectTradingIsSlip24Allowed(state, unsupportedNetworkAccount as any, true),
                ).toBe(false);
            },
        );
    });

    describe('selectTradingIsSlip24SellAllowed', () => {
        const setFirmwareVersion = (minorVersion: number, patchVersion: number) => {
            if (state.device.selectedDevice?.features) {
                state.device.selectedDevice.features.minor_version = minorVersion;
                state.device.selectedDevice.features.patch_version = patchVersion;
            }
        };

        beforeEach(() => {
            if (state.device.selectedDevice) {
                state.device.selectedDevice.unavailableCapabilities = undefined;
            }
        });

        it('should return false when firmware supports slip24 swaps but not sells', () => {
            setFirmwareVersion(12, 6);
            expect(selectTradingIsSlip24SellAllowed(state, accountBtc as any, true)).toBe(false);
        });

        it('should return true when firmware supports slip24 sells', () => {
            setFirmwareVersion(13, 0);
            expect(selectTradingIsSlip24SellAllowed(state, accountBtc as any, true)).toBe(true);
        });

        it('should return false when isSlip24Active is false', () => {
            setFirmwareVersion(13, 0);
            expect(selectTradingIsSlip24SellAllowed(state, accountBtc as any, false)).toBe(false);
        });
    });
});

describe('exchange allowance selectors', () => {
    const ACCOUNT_KEY = mockAccountKey({ descriptor: 'owner' });
    const USDT_CONTRACT = '0xdac17f958d2ee523a2206206994597c13d831ec7';
    const SPENDER = '0x1231deb6f5749ef6ce6943a275a1d3e7486f4eae';
    const APPROVE_CALLDATA = buildApprovalTransactionData({ spender: SPENDER, amount: '1' });
    const allowance = {
        accountKey: ACCOUNT_KEY,
        tokenContractAddress: USDT_CONTRACT,
        spender: SPENDER,
        requestId: 'read-1',
        confirmedTxCount: 1,
        status: 'loaded' as const,
        amount: '50',
    };
    const selectedQuote: ExchangeTrade = {
        send: `ethereum--${USDT_CONTRACT}` as CryptoId,
        status: 'APPROVAL_REQ',
        dexTx: { from: '0xowner', to: USDT_CONTRACT, value: '0', data: APPROVE_CALLDATA },
    };

    const createState = (
        exchange: Partial<TradingRootState['wallet']['trading']['exchange']>,
    ): TradingRootState => ({
        wallet: {
            trading: {
                ...initialState,
                exchange: { ...initialState.exchange, allowance, selectedQuote, ...exchange },
            },
        },
    });

    it('selectTradingExchangeAllowance returns the tracked allowance', () => {
        expect(selectTradingExchangeAllowance(createState({}))).toBe(allowance);
    });

    it('selectTradingExchangeSelectedQuoteAllowance returns the allowance matching the quote', () => {
        expect(selectTradingExchangeSelectedQuoteAllowance(createState({}), ACCOUNT_KEY)).toBe(
            allowance,
        );
    });

    it.each<[string, Partial<TradingRootState['wallet']['trading']['exchange']>, AccountKey]>([
        ['another account', {}, mockAccountKey({ descriptor: 'other' })],
        [
            'another spender',
            { allowance: { ...allowance, spender: '0x1111111111111111111111111111111111111111' } },
            ACCOUNT_KEY,
        ],
        [
            'a quote without approve calldata',
            { selectedQuote: { ...selectedQuote, dexTx: undefined } },
            ACCOUNT_KEY,
        ],
        ['no quote', { selectedQuote: undefined }, ACCOUNT_KEY],
        ['no tracked allowance', { allowance: undefined }, ACCOUNT_KEY],
    ])(
        'selectTradingExchangeSelectedQuoteAllowance is undefined for %s',
        (_description, exchange, accountKey) => {
            expect(
                selectTradingExchangeSelectedQuoteAllowance(createState(exchange), accountKey),
            ).toBeUndefined();
        },
    );
});

describe('SLIP-24 availability', () => {
    type Slip24StateParams = {
        isSlip24SettingEnabled: boolean;
        flags?: Record<string, boolean>;
    };

    const buildSlip24State = ({ isSlip24SettingEnabled, flags = {} }: Slip24StateParams) => ({
        messageSystem: mockMessageSystemStateWithFeatureFlags(flags),
        wallet: { settings: { ...initialWalletSettingsState, isSlip24SettingEnabled } },
    });

    it('treats the feature as enabled when the message system does not mention it', () => {
        expect(
            selectIsSlip24EnabledByMessageSystem(
                buildSlip24State({ isSlip24SettingEnabled: true }),
            ),
        ).toBe(true);
    });

    it('treats the feature as disabled when the message system turns it off', () => {
        const state = buildSlip24State({
            isSlip24SettingEnabled: true,
            flags: { 'trading.slip24': false },
        });

        expect(selectIsSlip24EnabledByMessageSystem(state)).toBe(false);
    });

    it.each([
        { featureFlag: true, isSlip24SettingEnabled: true, expected: true },
        { featureFlag: true, isSlip24SettingEnabled: false, expected: false },
        { featureFlag: false, isSlip24SettingEnabled: true, expected: false },
        { featureFlag: false, isSlip24SettingEnabled: false, expected: false },
    ])(
        'is active $expected when the feature is $featureFlag and the setting is $isSlip24SettingEnabled',
        ({ featureFlag, isSlip24SettingEnabled, expected }) => {
            const state = buildSlip24State({
                isSlip24SettingEnabled,
                flags: { 'trading.slip24': featureFlag },
            });

            expect(selectIsSlip24Active(state)).toBe(expected);
        },
    );

    describe('selectIsTradingSlip24Enabled', () => {
        const account = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

        const buildTradeSlip24State = (
            slip24StateParams: Slip24StateParams,
            firmware: Partial<Features> = { major_version: 2, minor_version: 12, patch_version: 5 },
        ) => {
            const slip24State = buildSlip24State(slip24StateParams);

            return {
                ...slip24State,
                device: { selectedDevice: mockSuiteDevice(undefined, firmware) },
                wallet: { ...slip24State.wallet, trading: initialState },
            } as unknown as Parameters<typeof selectIsTradingSlip24Enabled>[0];
        };

        it('is enabled when the setting is on for a supported network and firmware', () => {
            const state = buildTradeSlip24State({ isSlip24SettingEnabled: true });

            expect(selectIsTradingSlip24Enabled(state, account, 'exchange')).toBe(true);
        });

        it('is disabled when the setting is off', () => {
            const state = buildTradeSlip24State({ isSlip24SettingEnabled: false });

            expect(selectIsTradingSlip24Enabled(state, account, 'exchange')).toBe(false);
        });

        it('is disabled when the message system turns the feature off', () => {
            const state = buildTradeSlip24State({
                isSlip24SettingEnabled: true,
                flags: { 'trading.slip24': false },
            });

            expect(selectIsTradingSlip24Enabled(state, account, 'exchange')).toBe(false);
        });

        it('applies the sell firmware requirement only to sell', () => {
            const state = buildTradeSlip24State(
                { isSlip24SettingEnabled: true },
                { major_version: 2, minor_version: 12, patch_version: 6 },
            );

            expect(selectIsTradingSlip24Enabled(state, account, 'exchange')).toBe(true);
            expect(selectIsTradingSlip24Enabled(state, account, 'sell')).toBe(false);
        });
    });
});
