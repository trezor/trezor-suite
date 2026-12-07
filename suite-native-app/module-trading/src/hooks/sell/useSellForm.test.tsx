import { type Store } from '@reduxjs/toolkit';
import type { SellFiatTrade } from 'invity-api';

import { joinAmountWithSymbol } from '@suite-common/formatters';
import { tradingSellActions } from '@suite-common/trading';
import {
    type AccountsRootState,
    type WalletSettingsRootState,
    setBaseCurrency,
} from '@suite-common/wallet-core';
import { asAccountDescriptor } from '@suite-common/wallet-types';
import { getTranslation } from '@suite-native/intl';
import { act, renderHookWithStoreProvider, screen, waitFor } from '@suite-native/test-utils-store';
import {
    banxaBankTransferSellQuote,
    banxaCreditCardSellQuote,
    btcAsset,
    getBtcAccount,
    getEthAccount,
    moonpayCreditCardSellQuote,
    sellQuotes,
    usdcAsset,
} from '@suite-native/trading-fixtures';
import {
    type TradingRootState,
    selectSellAmountLimits,
    selectTradingResidenceCountry,
} from '@suite-native/trading-state';
import { type SellFormType } from '@suite-native/trading-types';
import { PROTO } from '@trezor/connect';

import { useSellForm } from './useSellForm';
import { createTradingTestStore } from '../../test-utils/tradingTestUtils';

type State = TradingRootState & AccountsRootState & WalletSettingsRootState;

const btc1Account = getBtcAccount({ descriptor: asAccountDescriptor('btc1normal') });
const eth1Account = getEthAccount({ descriptor: asAccountDescriptor('eth1normal') });

describe('useSellForm', () => {
    let store: Store<State>;

    const renderUseSellForm = () =>
        renderHookWithStoreProvider(() => useSellForm(), { services: { store } });

    const getInitializedStore = (bitcoinAmountUnit = PROTO.AmountUnit.BITCOIN) =>
        createTradingTestStore({
            tradeType: 'sell',
            overrides: {
                wallet: { settings: { bitcoinAmountUnit } },
            },
        });

    beforeEach(() => {
        store = getInitializedStore();
    });

    afterEach(async () => {
        await screen.unmount();
    });

    describe('sendAccount', () => {
        it('should be undefined by default', async () => {
            const { result } = await renderUseSellForm();

            expect(result.current.getValues('sendAccount')).toBeUndefined();
        });

        it('should update sendAccount value when account in redux store is changed', async () => {
            const { result } = await renderUseSellForm();

            await act(() => {
                store.dispatch(tradingSellActions.setTradingAccountKey(btc1Account.key));
            });

            expect(result.current.getValues('sendAccount')).toEqual(btc1Account);
        });
    });

    describe('validations', () => {
        describe('cryptoStringAmount', () => {
            it.each([
                [
                    '0.00001',
                    getTranslation('moduleTrading.validators.min', {
                        min: joinAmountWithSymbol('0.0001', 'BTC'),
                    }),
                ],
                [
                    '100',
                    getTranslation('moduleTrading.validators.max', {
                        max: joinAmountWithSymbol('50', 'BTC'),
                    }),
                ],
                ['1', 'Insufficient funds'],
            ])('should display error for crypto amount %s BTC', async (amount, expectedValue) => {
                const { result } = await renderUseSellForm();
                await act(() => {
                    store.dispatch(tradingSellActions.setTradingAccountKey(btc1Account.key));
                    result.current.setValue('amountInCrypto', true);
                    result.current.setValue('sendAsset', btcAsset);
                    result.current.setValue('cryptoStringAmount', amount);
                    store.dispatch(
                        tradingSellActions.setAmountLimits({
                            minCrypto: '0.0001',
                            maxCrypto: '50',
                            currency: 'BTC',
                        }),
                    );
                });

                await act(() => result.current.trigger('cryptoStringAmount'));

                const { error, invalid } = result.current.getFieldState('cryptoStringAmount');
                expect(invalid).toBe(true);
                expect(error).toEqual(expect.objectContaining({ message: expectedValue }));
            });

            it.each([
                [
                    '100',
                    getTranslation('moduleTrading.validators.min', {
                        min: joinAmountWithSymbol('10,000', 'sat'),
                    }),
                ],
                [
                    '10000000000',
                    getTranslation('moduleTrading.validators.max', {
                        max: joinAmountWithSymbol('5,000,000,000', 'sat'),
                    }),
                ],
                ['10000000', 'Insufficient funds'],
            ])('should display error for crypto amount %s SATS', async (amount, expectedValue) => {
                store = getInitializedStore(PROTO.AmountUnit.SATOSHI);
                const { result } = await renderUseSellForm();
                await act(() => {
                    store.dispatch(tradingSellActions.setTradingAccountKey(btc1Account.key));
                    result.current.setValue('amountInCrypto', true);
                    result.current.setValue('sendAsset', btcAsset);
                    result.current.setValue('cryptoStringAmount', amount);
                    store.dispatch(
                        tradingSellActions.setAmountLimits({
                            minCrypto: '0.0001',
                            maxCrypto: '50',
                            currency: 'BTC',
                        }),
                    );
                });

                await act(() => result.current.trigger('cryptoStringAmount'));

                const { error, invalid } = result.current.getFieldState('cryptoStringAmount');
                expect(invalid).toBe(true);
                expect(error).toEqual(expect.objectContaining({ message: expectedValue }));
            });

            it.each<[string, boolean]>([
                ['1', false],
                ['2', true],
            ])(
                'should use correct balance for USDC and amount %s',
                async (amount, expectedInvalid) => {
                    const { result } = await renderUseSellForm();
                    await act(() => {
                        store.dispatch(tradingSellActions.setTradingAccountKey(eth1Account.key));
                        result.current.setValue('amountInCrypto', true);
                        result.current.setValue('sendAsset', usdcAsset);
                        result.current.setValue('cryptoStringAmount', amount);
                    });

                    await act(() => result.current.trigger('cryptoStringAmount'));

                    const { invalid } = result.current.getFieldState('cryptoStringAmount');
                    expect(invalid).toBe(expectedInvalid);
                },
            );

            it("should be validated once the quote is selected and it changes it's value", async () => {
                const { result } = await renderUseSellForm();
                await act(() => {
                    store.dispatch(tradingSellActions.setTradingAccountKey(eth1Account.key));
                    result.current.setValue('amountInCrypto', false);
                    result.current.setValue('sendAsset', usdcAsset);
                    result.current.setValue('fiatStringAmount', '100');
                });

                await act(async () => {
                    result.current.setValue('quote', {
                        ...banxaCreditCardSellQuote,
                        cryptoStringAmount: '2',
                    });
                    // settle validations
                    await Promise.resolve();
                });

                const { invalid, error } = result.current.getFieldState('cryptoStringAmount');
                expect(invalid).toBe(true);
                expect(error).toEqual(
                    expect.objectContaining({
                        message: 'Insufficient funds',
                        type: 'insufficient-balance',
                    }),
                );
            });
        });

        describe('fiatStringAmount', () => {
            it.each([
                ['10', getTranslation('moduleTrading.validators.min', { min: '$1,000.00' })],
                ['3000', getTranslation('moduleTrading.validators.max', { max: '$2,000.00' })],
            ])('should display fiat error for amount %s', async (amount, expectedValue) => {
                const { result } = await renderUseSellForm();
                await act(() => {
                    store.dispatch(tradingSellActions.setTradingAccountKey(btc1Account.key));
                    result.current.setValue('amountInCrypto', false);
                    result.current.setValue('sendAsset', btcAsset);
                    result.current.setValue('fiatStringAmount', amount);
                    store.dispatch(
                        tradingSellActions.setAmountLimits({
                            minFiat: '1000',
                            maxFiat: '2000',
                            currency: 'USD',
                        }),
                    );
                });

                await act(() => result.current.trigger('fiatStringAmount'));

                const { error, invalid } = result.current.getFieldState('fiatStringAmount');
                expect(invalid).toBe(true);
                expect(error).toEqual(expect.objectContaining({ message: expectedValue }));
            });
        });

        it('should trigger validation once limits are loaded', async () => {
            await act(() => {
                store.dispatch(tradingSellActions.setAmountLimits(undefined));
                store.dispatch(tradingSellActions.setTradingAccountKey(btc1Account.key));
            });
            const { result } = await renderUseSellForm();
            await act(() => {
                result.current.setValue('sendAsset', btcAsset);
                result.current.setValue('amountInCrypto', true);
                result.current.setValue('cryptoStringAmount', '10');
            });

            await act(() => {
                store.dispatch(
                    tradingSellActions.setAmountLimits({ maxCrypto: '5', currency: 'BTC' }),
                );
            });

            await waitFor(() => {
                const { invalid } = result.current.getFieldState('cryptoStringAmount');
                expect(invalid).toBe(true);
            });
        });

        it('should revalidate crypto amount against balance after switching send accounts', async () => {
            const richBtcAccount = getBtcAccount({
                descriptor: asAccountDescriptor('btc1normal'),
                balance: '100000000',
                availableBalance: '100000000',
                formattedBalance: '1',
            });
            const poorBtcAccount = getBtcAccount({
                descriptor: asAccountDescriptor('btc2legacy'),
                balance: '10000',
                availableBalance: '10000',
                formattedBalance: '0.0001',
            });

            store = createTradingTestStore({
                tradeType: 'sell',
                overrides: {
                    wallet: { accounts: [richBtcAccount, poorBtcAccount] },
                },
            });

            const { result } = await renderUseSellForm();

            await act(() => {
                store.dispatch(tradingSellActions.setTradingAccountKey(richBtcAccount.key));
                result.current.setValue('amountInCrypto', true);
                result.current.setValue('sendAsset', btcAsset);
                result.current.setValue('cryptoStringAmount', '0.5');
            });

            await act(() => result.current.trigger('cryptoStringAmount'));

            expect(result.current.getFieldState('cryptoStringAmount').invalid).toBe(false);

            await act(() => {
                store.dispatch(tradingSellActions.setTradingAccountKey(poorBtcAccount.key));
            });

            await waitFor(() => {
                const { invalid, error } = result.current.getFieldState('cryptoStringAmount');
                expect(invalid).toBe(true);
                expect(error).toEqual(
                    expect.objectContaining({
                        message: getTranslation('moduleTrading.validators.insufficientBalance'),
                        type: 'insufficient-balance',
                    }),
                );
            });
        });

        describe('generalAlert', () => {
            it('should be undefined by default', async () => {
                const { result } = await renderUseSellForm();

                await act(() => {
                    store.dispatch(tradingSellActions.saveQuotes([] as SellFiatTrade[]));
                    store.dispatch(tradingSellActions.setAmountLimits(undefined));
                });

                expect(result.current.getValues('generalAlert')).toBeUndefined();
            });

            it('should be set when empty quotes are fetched and no limits are set', async () => {
                const { result } = await renderUseSellForm();

                await act(() => {
                    store.dispatch(
                        tradingSellActions.saveQuoteRequest({
                            cryptoCurrency: btcAsset.cryptoId,
                            amountInCrypto: true,
                            fiatCurrency: 'USD',
                        }),
                    );
                    store.dispatch(tradingSellActions.saveQuotes([] as SellFiatTrade[]));
                    store.dispatch(tradingSellActions.setAmountLimits(undefined));
                });

                expect(result.current.getValues('generalAlert')).toEqual(
                    getTranslation('moduleTrading.validators.noQuotes'),
                );
            });

            it('should be undefined when empty quotes are fetched and limits are set', async () => {
                const { result } = await renderUseSellForm();

                await act(() => {
                    store.dispatch(
                        tradingSellActions.saveQuoteRequest({
                            cryptoCurrency: btcAsset.cryptoId,
                            amountInCrypto: true,
                            fiatCurrency: 'USD',
                        }),
                    );
                    store.dispatch(tradingSellActions.saveQuotes([] as SellFiatTrade[]));
                    store.dispatch(
                        tradingSellActions.setAmountLimits({
                            currency: 'BTC',
                            minCrypto: '0.0001',
                        }),
                    );
                });

                expect(result.current.getValues('generalAlert')).toBeUndefined();
            });

            it('should be undefined once quotes are fetched', async () => {
                const { result } = await renderUseSellForm();

                await act(() => {
                    store.dispatch(
                        tradingSellActions.saveQuoteRequest({
                            cryptoCurrency: btcAsset.cryptoId,
                            amountInCrypto: true,
                            fiatCurrency: 'USD',
                        }),
                    );
                    store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
                    store.dispatch(tradingSellActions.setAmountLimits(undefined));
                });

                expect(result.current.getValues('generalAlert')).toBeUndefined();
            });

            it('should be cleared once quotes are fetched', async () => {
                const { result } = await renderUseSellForm();

                await act(() => {
                    store.dispatch(
                        tradingSellActions.saveQuoteRequest({
                            cryptoCurrency: btcAsset.cryptoId,
                            amountInCrypto: true,
                            fiatCurrency: 'USD',
                        }),
                    );
                    store.dispatch(tradingSellActions.saveQuotes([] as SellFiatTrade[]));
                    store.dispatch(tradingSellActions.setAmountLimits(undefined));
                });

                await act(() => {
                    store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
                });

                expect(result.current.getValues('generalAlert')).toBeUndefined();
            });
        });
    });

    describe('on quotes change', () => {
        const initFormAndQuoteRequest = async (form: SellFormType) => {
            await act(() => {
                form.setValue('sendAsset', btcAsset);
                form.setValue('sendAccount', btc1Account);
                form.setValue('amountInCrypto', false);
                form.setValue('fiatStringAmount', '10');
            });
            await act(() => {
                store.dispatch(
                    tradingSellActions.saveQuoteRequest({
                        cryptoCurrency: btcAsset.cryptoId,
                        amountInCrypto: true,
                        fiatCurrency: 'USD',
                    }),
                );
            });
        };

        it('if no quote is selected should select best rated quote with bankTransfer payment method', async () => {
            const { result } = await renderUseSellForm();

            await initFormAndQuoteRequest(result.current);
            await act(() => {
                store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
            });

            expect(result.current.getValues('quote')).toEqual(banxaBankTransferSellQuote);
        });

        it('if no quote is selected and no bankTransferQuote is available should select first quote', async () => {
            const { result } = await renderUseSellForm();
            await initFormAndQuoteRequest(result.current);

            await act(() => {
                store.dispatch(
                    tradingSellActions.saveQuotes([
                        banxaCreditCardSellQuote,
                        moonpayCreditCardSellQuote,
                    ]),
                );
            });

            expect(result.current.getValues('quote')).toEqual(banxaCreditCardSellQuote);
        });

        describe('when quote is selected and new quotes are fetched', () => {
            it('should set quote to undefined when no quotes are available', async () => {
                const { result } = await renderUseSellForm();
                await initFormAndQuoteRequest(result.current);

                await act(() => {
                    result.current.setValue('quote', banxaCreditCardSellQuote);
                });

                await act(() => {
                    store.dispatch(tradingSellActions.saveQuotes([]));
                });

                expect(result.current.getValues('quote')).toBeUndefined();
            });

            it('should select quote with same payment method and provider', async () => {
                const { result } = await renderUseSellForm();
                await initFormAndQuoteRequest(result.current);

                await act(() => {
                    result.current.setValue('quote', {
                        ...moonpayCreditCardSellQuote,
                        orderId: 'test1',
                    });
                });

                await act(() => {
                    store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
                });

                expect(result.current.getValues('quote')).toEqual(moonpayCreditCardSellQuote);
            });

            it('should select quote with same payment method if provider is not available', async () => {
                const { result } = await renderUseSellForm();
                await initFormAndQuoteRequest(result.current);

                await act(() => {
                    result.current.setValue('quote', {
                        ...moonpayCreditCardSellQuote,
                        orderId: 'test1',
                    });
                });

                await act(() => {
                    store.dispatch(tradingSellActions.saveQuotes(sellQuotes.slice(0, 2)));
                });

                expect(result.current.getValues('quote')).toEqual(banxaCreditCardSellQuote);
            });

            it('should select best rated quote if neither same payment method nor provider are available', async () => {
                const { result } = await renderUseSellForm();
                await initFormAndQuoteRequest(result.current);

                await act(() => {
                    result.current.setValue('quote', {
                        ...moonpayCreditCardSellQuote,
                        orderId: 'test1',
                    });
                });

                await act(() => {
                    store.dispatch(tradingSellActions.saveQuotes([banxaBankTransferSellQuote]));
                });

                expect(result.current.getValues('quote')).toEqual(banxaBankTransferSellQuote);
            });

            it('should update cryptoValue when selected quote is changed and truncate it to 9 decimals', async () => {
                const { result } = await renderUseSellForm();
                await initFormAndQuoteRequest(result.current);
                await act(() => {
                    store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
                });

                await act(() => {
                    result.current.setValue('quote', banxaBankTransferSellQuote);
                });

                expect(result.current.getValues('cryptoStringAmount')).toBe('0.025396001');
            });
            it('should update fiatAmount when selected quote is changed and user inserted cryptoAmount and truncate it to 3 decimals', async () => {
                const { result } = await renderUseSellForm();
                await initFormAndQuoteRequest(result.current);
                await act(() => {
                    result.current.setValue('amountInCrypto', true);
                    result.current.setValue('cryptoStringAmount', '0.1');
                    store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
                });

                await act(() => {
                    result.current.setValue('quote', moonpayCreditCardSellQuote);
                });

                expect(result.current.getValues('fiatStringAmount')).toBe('100.062');
            });

            it('should clear cryptoValue when no quotes are available and user inserted fiatValue', async () => {
                const { result } = await renderUseSellForm();
                await initFormAndQuoteRequest(result.current);
                await act(() => {
                    store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
                });

                await act(() => {
                    store.dispatch(tradingSellActions.saveQuotes([]));
                });

                expect(result.current.getValues('cryptoStringAmount')).toBeUndefined();
                expect(result.current.getValues('fiatStringAmount')).toBe('10');
            });

            it('should clear fiatValue when no quotes are available and user inserted cryptoValue', async () => {
                const { result } = await renderUseSellForm();
                await initFormAndQuoteRequest(result.current);
                await act(() => {
                    result.current.setValue('amountInCrypto', true);
                    result.current.setValue('cryptoStringAmount', '0.1');
                    store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
                });

                await act(() => {
                    store.dispatch(tradingSellActions.saveQuotes([]));
                });

                expect(result.current.getValues('fiatStringAmount')).toBeUndefined();
                expect(result.current.getValues('cryptoStringAmount')).toBe('0.1');
            });
        });
    });

    describe('on country change', () => {
        it('should set country to redux on change', async () => {
            const { result } = await renderUseSellForm();

            await act(() => {
                result.current.setValue('country', {
                    value: 'CA',
                    label: '🇨🇦 Canada',
                    shortLabel: '🇨🇦 CAN',
                    codeAlpha3: 'CAN',
                    flag: '🇨🇦',
                    name: 'Canada',
                });
            });

            expect(selectTradingResidenceCountry(store.getState())).toBe('CA');
        });
    });

    describe('on base currency change', () => {
        it('should keep fiatCurrency and amount limits on mount', async () => {
            const { result } = await renderUseSellForm();

            expect(result.current.getValues('fiatCurrency')).toBe('usd');
            expect(selectSellAmountLimits(store.getState())).toBeDefined();
        });

        it('should update fiatCurrency to the new base currency', async () => {
            const { result } = await renderUseSellForm();

            await act(() => {
                store.dispatch(setBaseCurrency('eur'));
            });

            expect(result.current.getValues('fiatCurrency')).toBe('eur');
        });

        it('should clear amount limits', async () => {
            await renderUseSellForm();

            await act(() => {
                store.dispatch(setBaseCurrency('eur'));
            });

            expect(selectSellAmountLimits(store.getState())).toBeUndefined();
        });
    });
});
