import { Platform } from 'react-native';

import type { BuyTrade } from 'invity-api';

import { type NetworkSymbol, type NetworksRootState } from '@suite-common/networks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { type TradingBuyCatalog } from '@suite-common/trading';
import { asNetworkSymbol } from '@suite-common/wallet-config';
import { type AccountsRootState, type WalletSettingsRootState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { FeatureFlag, type FeatureFlagsRootState } from '@suite-native/feature-flags';
import {
    buyQuotes,
    getBtcAccount,
    getBuyCatalog,
    getWalletState,
    mercuryoApplePayBuyQuote,
} from '@suite-native/trading-fixtures';

import { type TradingRootState } from '../reducers';
import {
    getBuySupportedFiatCurrencyItems,
    selectBuyAmountLimits,
    selectBuyBestQuotesForAvailablePaymentMethods,
    selectBuyFormDefaultValues,
    selectBuyQuotesByPaymentMethodNative,
    selectBuySelectedReceiveAccount,
    selectBuyTradeableAssets,
    selectTradingBuy,
    selectValidTradingBuyQuotesNative,
} from './buySelectors';

const supportedCoins: readonly NetworkSymbol[] = [
    asNetworkSymbol('btc'),
    asNetworkSymbol('eth'),
    asNetworkSymbol('base'),
];

describe('buySelectors', () => {
    let state: TradingRootState &
        AccountsRootState &
        FeatureFlagsRootState &
        NetworksRootState &
        WalletSettingsRootState;

    let buyCatalog: TradingBuyCatalog;

    beforeEach(() => {
        buyCatalog = getBuyCatalog();
        Platform.OS = 'ios';
        jest.spyOn(Platform, 'select').mockImplementation(
            (specifics: any) => specifics.ios ?? specifics.default,
        );
        state = {
            networks: mockNetworksState(supportedCoins),
            wallet: getWalletState(),
            featureFlags: {
                [FeatureFlag.AreDebugOnlyNetworksEnabled]: false,
                [FeatureFlag.AreExperimentalOnlyNetworksEnabled]: false,
            } as FeatureFlagsRootState['featureFlags'],
        };
    });

    it('selectTradingBuy should select trading buy state', () => {
        expect(selectTradingBuy(state)).toEqual(state.wallet.trading.buy);
    });

    describe('selectBuySelectedReceiveAccount', () => {
        let account: Account;

        beforeEach(() => {
            account = getBtcAccount();
            state.wallet.trading.buy.tradingAccountKey = account.key;
            state.wallet.trading.buy.receiveAddress = account.addresses?.used[0]?.address;
        });

        it('should be undefined when no tradingAccountKey is defined', () => {
            state.wallet.trading.buy.tradingAccountKey = undefined;

            expect(selectBuySelectedReceiveAccount(state)).toBeUndefined();
        });

        it('should select receiveAccount and receiveAddress', () => {
            expect(selectBuySelectedReceiveAccount(state)).toEqual({
                account,
                address: account.addresses?.used[0],
            });
        });

        it('should be stable', () => {
            expect(selectBuySelectedReceiveAccount(state)).toBe(
                selectBuySelectedReceiveAccount(state),
            );
        });

        it('should be stable across dispatches that do not change the account', () => {
            const first = selectBuySelectedReceiveAccount(state);
            // A dispatch produces a new top-level state reference while the account stays the same.
            const nextState = { ...state };

            expect(selectBuySelectedReceiveAccount(nextState)).toBe(first);
        });

        it('should return undefined when no account with given key exists', () => {
            state.wallet.trading.buy.tradingAccountKey = mockAccountKey({
                descriptor: 'unknownAccountKey',
            });

            expect(selectBuySelectedReceiveAccount(state)).toBeUndefined();
        });
    });

    describe('selectBuyTradeableAssets', () => {
        it('should select only coins with buy set to true', () => {
            expect(selectBuyTradeableAssets(state, buyCatalog.supportedCryptoCurrencies)).toEqual([
                expect.objectContaining({ cryptoId: 'bitcoin' }),
                expect.objectContaining({ cryptoId: 'ethereum' }),
                expect.objectContaining({
                    cryptoId: 'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                }),
                expect.objectContaining({
                    cryptoId: 'base--0x0000000000000000000000000000000000000000',
                }),
            ]);
        });

        it('should be stable', () => {
            const first = selectBuyTradeableAssets(state, buyCatalog.supportedCryptoCurrencies);
            const second = selectBuyTradeableAssets(state, buyCatalog.supportedCryptoCurrencies);

            expect(first).toBe(second);
        });

        it('should be empty array when coins are not set', () => {
            state.wallet.trading.info.coins = undefined;

            expect(selectBuyTradeableAssets(state, buyCatalog.supportedCryptoCurrencies)).toEqual(
                [],
            );
        });

        describe.skip('debug-only networks', () => {
            // There are currently no debug only networks. Skipping
        });
    });

    describe('selectBuyFormDefaultValues', () => {
        it('should return object with empty values when buy info is not initialized ', () => {
            expect(selectBuyFormDefaultValues(state, undefined)).toEqual({});
        });

        it('should return object with computed default values', () => {
            expect(selectBuyFormDefaultValues(state, buyCatalog)).toEqual({
                fiatCurrency: 'usd',
                country: expect.objectContaining({
                    value: 'CZ',
                }),
                amountInCrypto: false,
            });
        });

        it('should respect residence settings', () => {
            state.wallet.trading.residence.country = 'DE';

            expect(selectBuyFormDefaultValues(state, buyCatalog)).toEqual(
                expect.objectContaining({
                    country: expect.objectContaining({
                        value: 'DE',
                    }),
                }),
            );
        });

        it('should use suggested fiat currency if base currency is not supported', () => {
            state.wallet.settings.localCurrency = 'jpy';

            expect(selectBuyFormDefaultValues(state, buyCatalog)).toEqual(
                expect.objectContaining({
                    fiatCurrency: 'czk',
                }),
            );
        });

        it('should use default value for fiat currency if base currency is not supported and no fiat is suggested', () => {
            state.wallet.settings.localCurrency = 'jpy';
            buyCatalog.buyInfo.suggestedFiatCurrency = undefined;

            expect(selectBuyFormDefaultValues(state, buyCatalog)).toEqual(
                expect.objectContaining({
                    fiatCurrency: 'usd',
                }),
            );
        });

        it('should not specify country if country is not in the list', () => {
            buyCatalog.buyInfo.country = 'XX';

            expect(selectBuyFormDefaultValues(state, buyCatalog)).toEqual(
                expect.objectContaining({
                    country: expect.objectContaining({
                        value: 'unknown',
                    }),
                }),
            );
        });

        it('should not specify country if country is sanctioned', () => {
            buyCatalog.buyInfo.country = 'KP';

            expect(selectBuyFormDefaultValues(state, buyCatalog)).toEqual(
                expect.objectContaining({
                    country: expect.objectContaining({
                        value: 'unknown',
                    }),
                }),
            );
        });

        it('should restore persisted subdivision when valid for the selected country', () => {
            state.wallet.trading.residence.country = 'US';
            state.wallet.trading.residence.countrySubdivision = 'CA';

            expect(selectBuyFormDefaultValues(state, buyCatalog)).toEqual(
                expect.objectContaining({
                    country: expect.objectContaining({ value: 'US' }),
                    countrySubdivision: expect.objectContaining({
                        value: 'CA',
                        name: 'California',
                    }),
                }),
            );
        });

        it('should ignore stale persisted subdivision when country does not require one', () => {
            state.wallet.trading.residence.country = 'DE';
            state.wallet.trading.residence.countrySubdivision = 'CA';

            expect(
                selectBuyFormDefaultValues(state, buyCatalog).countrySubdivision,
            ).toBeUndefined();
        });
    });

    describe('getBuySupportedFiatCurrencyItems', () => {
        it('should return supportedFiatCurrencies', () => {
            expect(getBuySupportedFiatCurrencyItems(buyCatalog)).toEqual([
                {
                    displayValue: 'USD',
                    label: 'United States Dollar',
                    value: 'usd',
                },
                {
                    displayValue: 'EUR',
                    label: 'Euro',
                    value: 'eur',
                },
                {
                    displayValue: 'CZK',
                    label: 'Czech Koruna',
                    value: 'czk',
                },
            ]);
        });
    });

    describe('selectBuyAmountLimits', () => {
        it('should return amount limits', () => {
            expect(selectBuyAmountLimits(state)).toEqual({
                currency: 'BTC',
                maxCrypto: '50',
                minCrypto: '0.0001',
            });
        });
    });

    describe('selectValidMobileTradingBuyQuotes', () => {
        beforeEach(() => {
            state.wallet.trading.buy.quotes = [
                ...buyQuotes,
                { ...mercuryoApplePayBuyQuote, exchange: 'simplex', orderId: 'order_id_4' },
            ] as BuyTrade[];
        });

        it('should return valid quotes', () => {
            expect(selectValidTradingBuyQuotesNative(state)).toEqual([
                expect.objectContaining({ orderId: 'order_id_0' }),
                expect.objectContaining({ orderId: 'order_id_1' }),
                expect.objectContaining({ orderId: 'order_id_3' }),
                expect.objectContaining({ orderId: 'order_id_4' }),
            ]);
        });

        it('should be stable', () => {
            expect(selectValidTradingBuyQuotesNative(state)).toBe(
                selectValidTradingBuyQuotesNative(state),
            );
        });

        describe('on android device', () => {
            it('should ignore applePay', () => {
                Platform.OS = 'android';
                (Platform.select as jest.Mock).mockImplementation(
                    specifics => specifics.android ?? specifics.default,
                );

                expect(selectValidTradingBuyQuotesNative(state)).toEqual([
                    expect.objectContaining({ orderId: 'order_id_1' }),
                    expect.objectContaining({ orderId: 'order_id_3' }),
                    expect.objectContaining({ orderId: 'order_id_4' }),
                ]);
            });
        });
    });

    describe('selectBuyBestQuotesForAvailablePaymentMethods', () => {
        beforeEach(() => {
            state.wallet.trading.buy.quotes = buyQuotes;
        });

        it('should return only first quote for each payment method', () => {
            expect(selectBuyBestQuotesForAvailablePaymentMethods(state)).toEqual([
                expect.objectContaining({
                    paymentMethod: 'googlePay',
                    rate: 9991.316675433,
                }),
                expect.objectContaining({
                    paymentMethod: 'applePay',
                    rate: 9998.316675433,
                }),
                expect.objectContaining({
                    paymentMethod: 'creditCard',
                    rate: 20000,
                }),
            ]);
        });

        it('should be stable', () => {
            expect(selectBuyBestQuotesForAvailablePaymentMethods(state)).toBe(
                selectBuyBestQuotesForAvailablePaymentMethods(state),
            );
        });

        it('should ignore quotes without payment method', () => {
            const quote = {
                ...mercuryoApplePayBuyQuote,
                paymentMethod: undefined,
            } as unknown as BuyTrade;

            state.wallet.trading.buy.quotes = [quote];

            expect(selectBuyBestQuotesForAvailablePaymentMethods(state)).toEqual([]);
        });

        it('should ignore quotes without payment method name', () => {
            const quote = {
                ...mercuryoApplePayBuyQuote,
                paymentMethodName: undefined,
            } as unknown as BuyTrade;

            state.wallet.trading.buy.quotes = [quote];

            expect(selectBuyBestQuotesForAvailablePaymentMethods(state)).toEqual([]);
        });

        it('should sort quotes by rate', () => {
            const quote1 = {
                ...mercuryoApplePayBuyQuote,
                paymentMethod: 'creditCard',
                rate: 20000,
            } as BuyTrade;
            const quote2 = {
                ...mercuryoApplePayBuyQuote,
                paymentMethod: 'applePay',
                rate: 10000,
            } as BuyTrade;

            state.wallet.trading.buy.quotes = [quote1, quote2];

            expect(selectBuyBestQuotesForAvailablePaymentMethods(state)).toEqual([quote2, quote1]);
        });
    });

    describe('selectMobileBuyQuotesByPaymentMethod', () => {
        beforeEach(() => {
            state.wallet.trading.buy.quotes = [
                ...buyQuotes,
                { ...mercuryoApplePayBuyQuote, exchange: 'simplex', orderId: 'order_id_4' },
            ] as BuyTrade[];
        });

        it('should select valid quotes', () => {
            expect(selectBuyQuotesByPaymentMethodNative(state, 'creditCard')).toEqual({
                fixed: [
                    expect.objectContaining({ orderId: 'order_id_1' }),
                    expect.objectContaining({ orderId: 'order_id_3' }),
                ],
            });
        });

        it('should be stable', () => {
            expect(selectBuyQuotesByPaymentMethodNative(state, 'creditCard')).toBe(
                selectBuyQuotesByPaymentMethodNative(state, 'creditCard'),
            );
        });
    });
});
