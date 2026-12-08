import type { FiatCurrencyCode } from 'invity-api';

import { type TradingSellCatalog } from '@suite-common/trading';
import { type AccountsRootState, type WalletSettingsRootState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import {
    getBtcAccount,
    getSellCatalog,
    getWalletState,
    sellQuotes,
} from '@suite-native/trading-fixtures';

import { type TradingRootState } from '../reducers';
import {
    getSellSupportedFiatCurrencyItems,
    selectSellFormDefaultValues,
    selectSellQuotesByPaymentMethod,
    selectSellSelectedSendAccount,
} from './sellSelectors';

describe('sellSelectors', () => {
    let state: TradingRootState & AccountsRootState & WalletSettingsRootState;
    let sellCatalog: TradingSellCatalog;

    beforeEach(() => {
        state = { wallet: getWalletState({ tradeType: 'sell' }) };
        sellCatalog = getSellCatalog();
    });

    describe('getSellSupportedFiatCurrencyItems', () => {
        it('should return supportedFiatCurrencies with proper formatting', () => {
            expect(
                getSellSupportedFiatCurrencyItems({
                    ...sellCatalog,
                    supportedFiatCurrencies: new Set(['usd', 'eur', 'czk']),
                }),
            ).toEqual([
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

        it('should handle unknown currency codes', () => {
            expect(
                getSellSupportedFiatCurrencyItems({
                    ...sellCatalog,
                    // The catalog can list a currency code that the app does not know.
                    supportedFiatCurrencies: new Set(['unknown', 'usd'] as FiatCurrencyCode[]),
                }),
            ).toEqual([
                {
                    displayValue: 'UNKNOWN',
                    label: 'UNKNOWN',
                    value: 'unknown',
                },
                {
                    displayValue: 'USD',
                    label: 'United States Dollar',
                    value: 'usd',
                },
            ]);
        });
    });

    describe('selectSellFormDefaultValues', () => {
        beforeEach(() => {
            sellCatalog = { ...sellCatalog, supportedFiatCurrencies: new Set(['usd', 'eur']) };

            // Mock the coins info
            state.wallet.trading.info.coins = {
                bitcoin: {
                    symbol: 'btc',
                    name: 'Bitcoin',
                    coingeckoId: 'bitcoin',
                    services: {
                        buy: true,
                        sell: true,
                        exchange: true,
                    },
                },
            };
        });

        it('should return object with computed default values', () => {
            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual({
                fiatCurrency: 'usd',
                country: expect.objectContaining({
                    value: 'CZ',
                }),
                amountInCrypto: false,
            });
        });

        it('should use supported base currency as fiat currency', () => {
            state.wallet.settings.localCurrency = 'eur';

            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual(
                expect.objectContaining({
                    fiatCurrency: 'eur',
                }),
            );
        });

        it('should use suggested fiat currency if base currency is not supported', () => {
            state.wallet.settings.localCurrency = 'czk';
            sellCatalog.suggestedFiatCurrency = 'EUR';

            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual(
                expect.objectContaining({
                    fiatCurrency: 'eur',
                }),
            );
        });

        it('should prefer supported base currency over suggested fiat currency', () => {
            state.wallet.settings.localCurrency = 'usd';
            sellCatalog.suggestedFiatCurrency = 'EUR';

            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual(
                expect.objectContaining({
                    fiatCurrency: 'usd',
                }),
            );
        });

        it('should fall back to USD if base currency is not supported and no fiat is suggested', () => {
            state.wallet.settings.localCurrency = 'czk';

            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual(
                expect.objectContaining({
                    fiatCurrency: 'usd',
                }),
            );
        });

        it('should respect residence settings', () => {
            state.wallet.trading.residence.country = 'DE';

            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual(
                expect.objectContaining({
                    country: expect.objectContaining({
                        value: 'DE',
                    }),
                }),
            );
        });

        it('should return empty object before the sell catalog loads', () => {
            expect(selectSellFormDefaultValues(state, undefined)).toEqual({});
        });

        it('should return empty object when coins are not set', () => {
            state.wallet.trading.info.coins = undefined;

            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual({});
        });

        it('should not specify country if country is not in the list', () => {
            sellCatalog.country = 'XX';

            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual(
                expect.objectContaining({
                    country: expect.objectContaining({
                        value: 'unknown',
                    }),
                }),
            );
        });

        it('should not specify country if country is sanctioned', () => {
            sellCatalog.country = 'KP';

            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual(
                expect.objectContaining({
                    country: expect.objectContaining({
                        value: 'unknown',
                    }),
                }),
            );
        });

        it('should use USD as default fiat currency', () => {
            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual(
                expect.objectContaining({
                    fiatCurrency: 'usd',
                }),
            );
        });

        it('should set amountInCrypto to false by default', () => {
            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual(
                expect.objectContaining({
                    amountInCrypto: false,
                }),
            );
        });

        it('should be stable', () => {
            expect(selectSellFormDefaultValues(state, sellCatalog)).toBe(
                selectSellFormDefaultValues(state, sellCatalog),
            );
        });

        it('should restore persisted subdivision when valid for the selected country', () => {
            state.wallet.trading.residence.country = 'US';
            state.wallet.trading.residence.countrySubdivision = 'CA';

            expect(selectSellFormDefaultValues(state, sellCatalog)).toEqual(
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
                selectSellFormDefaultValues(state, sellCatalog).countrySubdivision,
            ).toBeUndefined();
        });
    });

    describe('selectSellSelectedSendAccount', () => {
        let account: Account;

        beforeEach(() => {
            account = getBtcAccount();
            state.wallet.trading.sell.tradingAccountKey = account.key;
        });

        it('should be undefined when no tradingAccountKey is defined', () => {
            state.wallet.trading.sell.tradingAccountKey = undefined;

            expect(selectSellSelectedSendAccount(state)).toBeUndefined();
        });

        it('should select receiveAccount and receiveAddress', () => {
            expect(selectSellSelectedSendAccount(state)).toEqual(account);
        });

        it('should be stable', () => {
            expect(selectSellSelectedSendAccount(state)).toBe(selectSellSelectedSendAccount(state));
        });

        it('should be stable across dispatches that do not change the account', () => {
            const first = selectSellSelectedSendAccount(state);
            // A dispatch produces a new top-level state reference while the account stays the same.
            const nextState = { ...state };

            expect(selectSellSelectedSendAccount(nextState)).toBe(first);
        });

        it('should return undefined when no account with given key exists', () => {
            state.wallet.trading.sell.tradingAccountKey = mockAccountKey({
                descriptor: 'unknownAccountKey',
            });

            expect(selectSellSelectedSendAccount(state)).toBeUndefined();
        });
    });

    describe('selectSellQuotesByPaymentMethod', () => {
        beforeEach(() => {
            state.wallet.trading.sell.quotes = sellQuotes;
        });

        it('should select valid quotes', () => {
            expect(selectSellQuotesByPaymentMethod(state, 'creditCard')).toEqual({
                fixed: [
                    expect.objectContaining({ orderId: 'order_id_0' }),
                    expect.objectContaining({ orderId: 'order_id_2' }),
                ],
            });
        });

        it('should be stable', () => {
            expect(selectSellQuotesByPaymentMethod(state, 'creditCard')).toBe(
                selectSellQuotesByPaymentMethod(state, 'creditCard'),
            );
        });
    });
});
