import { type Store } from '@reduxjs/toolkit';
import type { ExchangeTrade } from 'invity-api';

import { joinAmountWithSymbol } from '@suite-common/formatters';
import {
    exchangeThunks,
    selectTradingProviderMetadata,
    tradingExchangeActions,
} from '@suite-common/trading';
import { type AccountsRootState, type WalletSettingsRootState } from '@suite-common/wallet-core';
import { asAccountDescriptor } from '@suite-common/wallet-types';
import { getTranslation } from '@suite-native/intl';
import { act, renderHookWithStoreProvider, waitFor } from '@suite-native/test-utils-store';
import {
    accounts,
    btc1NormalAccount,
    btcAsset,
    cexdirectFloatingQuote,
    eth1NormalAccount,
    ethAsset,
    exchangeCexdirect,
    exchangeQuotes,
    getBtcAccount,
    invityDexQuote,
    mercuryoFixedBestQuote,
    mercuryoFixedWorstQuote,
    oneInchFusionPlusWithoutEip712SignDataQuote,
    oneInchFusionQuote,
    usdcAsset,
} from '@suite-native/trading-fixtures';
import { type TradingRootState } from '@suite-native/trading-state';
import { type ExchangeFormType } from '@suite-native/trading-types';
import { PROTO } from '@trezor/connect';

import { useExchangeForm } from './useExchangeForm';
import { createTradingTestStore } from '../../test-utils/tradingTestUtils';

type State = TradingRootState & AccountsRootState & WalletSettingsRootState;

type PrefetchDexQuoteApprovalThunk = typeof exchangeThunks.prefetchDexQuoteApprovalThunk;

jest.mock('@suite-native/transaction-management', () => ({
    ...jest.requireActual('@suite-native/transaction-management'),
    useMaxSpendableAmount: jest.fn(({ accountKey, symbol, tokenContract }) => {
        if (!accountKey || !symbol) {
            return { maxSpendableAmount: undefined };
        }

        if (tokenContract) {
            const maxSpendableAmountByTokenContract: Record<string, string | undefined> = {
                '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48': '1',
                '0xdac17f958d2ee523a2206206994597c13d831ec7': '1',
            };

            return { maxSpendableAmount: maxSpendableAmountByTokenContract[tokenContract] };
        }

        if (symbol === 'btc') {
            return { maxSpendableAmount: '0.01' };
        }

        return { maxSpendableAmount: undefined };
    }),
}));

const createPrefetchDexQuoteApprovalThunkMock = (
    arg: Parameters<PrefetchDexQuoteApprovalThunk>[0],
): ReturnType<PrefetchDexQuoteApprovalThunk> => {
    const result = Promise.resolve(undefined) as unknown as ReturnType<
        ReturnType<PrefetchDexQuoteApprovalThunk>
    >;
    result.abort = jest.fn();
    result.requestId = 'mock-request-id';
    result.arg = arg;
    result.unwrap = () => Promise.resolve(undefined);

    return () => result;
};

const btc1AccountKey = btc1NormalAccount.key;
const eth1AccountKey = eth1NormalAccount.key;
const accountDeviceState = btc1NormalAccount.deviceState;

describe('useExchangeForm', () => {
    let store: Store<State>;

    const renderUseExchangeForm = () =>
        renderHookWithStoreProvider(() => useExchangeForm(), { services: { store } });

    const getInitializedStore = (bitcoinAmountUnit = PROTO.AmountUnit.BITCOIN) =>
        createTradingTestStore({
            tradeType: 'exchange',
            overrides: {
                device: {
                    selectedDevice: {
                        state: {
                            staticSessionId: accountDeviceState,
                        },
                    },
                },
                wallet: {
                    accounts,
                    settings: {
                        bitcoinAmountUnit,
                    },
                },
            },
        });

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
        store = getInitializedStore();

        jest.spyOn(exchangeThunks, 'prefetchDexQuoteApprovalThunk').mockImplementation(
            createPrefetchDexQuoteApprovalThunkMock,
        );
    });

    describe('on quotes change', () => {
        it('should select first fixed quote if rate is better than first floating quote', async () => {
            const { result } = await renderUseExchangeForm();
            await act(() => {
                store.dispatch(
                    tradingExchangeActions.saveQuotes([
                        mercuryoFixedWorstQuote,
                        mercuryoFixedBestQuote,
                        { ...cexdirectFloatingQuote, rate: 0.000008 },
                    ]),
                );
            });

            expect(result.current.getValues('quote')).toEqual(
                expect.objectContaining({
                    quoteId: 'mercuryo-fixed-worst',
                }),
            );
        });

        it('should select first floating quote if rate is better than first fixed quote', async () => {
            const { result } = await renderUseExchangeForm();
            await act(() => {
                store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
            });

            expect(result.current.getValues('quote')).toEqual(
                expect.objectContaining({
                    quoteId: 'cexdirect-floating',
                }),
            );
        });

        it('should select first fixed quote if no floating quote is available', async () => {
            const { result } = await renderUseExchangeForm();
            await act(() => {
                store.dispatch(
                    tradingExchangeActions.saveQuotes([
                        mercuryoFixedWorstQuote,
                        mercuryoFixedBestQuote,
                    ]),
                );
            });

            expect(result.current.getValues('quote')).toEqual(
                expect.objectContaining({
                    quoteId: 'mercuryo-fixed-worst',
                }),
            );
        });

        it('should select floating quote when fixed is not available', async () => {
            const { result } = await renderUseExchangeForm();
            await act(() => {
                store.dispatch(
                    tradingExchangeActions.saveQuotes([cexdirectFloatingQuote, invityDexQuote]),
                );
            });

            expect(result.current.getValues('quote')).toEqual(
                expect.objectContaining({
                    quoteId: 'cexdirect-floating',
                }),
            );
        });

        it('should select dex quote when no other quotes are available', async () => {
            const { result } = await renderUseExchangeForm();
            await act(() => {
                store.dispatch(tradingExchangeActions.saveQuotes([invityDexQuote]));
            });

            expect(result.current.getValues('quote')).toEqual(
                expect.objectContaining({
                    quoteId: 'invity-dex',
                }),
            );
        });

        it('should set quote to undefined when no quotes are available', async () => {
            const { result } = await renderUseExchangeForm();
            await act(() => {
                store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
            });
            await act(() => {
                store.dispatch(tradingExchangeActions.saveQuotes([]));
            });

            expect(result.current.getValues('quote')).toBeUndefined();
        });

        it('should set receiveCryptoAmount based on selected quote', async () => {
            const { result } = await renderUseExchangeForm();
            await act(() => {
                result.current.setValue('sendAsset', usdcAsset);
                result.current.setValue('receiveAsset', btcAsset);
                store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
            });

            expect(result.current.getValues('receiveCryptoAmount')).toBe('0.00089118');
        });

        it('should clear receiveCryptoAmount when receive asset does not match selected quote', async () => {
            const { result } = await renderUseExchangeForm();
            await act(() => {
                result.current.setValue('sendAsset', usdcAsset);
                result.current.setValue('receiveAsset', btcAsset);
                store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
            });

            await act(() => {
                result.current.setValue('receiveAsset', ethAsset);
            });

            expect(result.current.getValues('receiveCryptoAmount')).toBeUndefined();
        });

        it('should set receiveCryptoAmount in sats when using BTC and amount in sats', async () => {
            store = getInitializedStore(PROTO.AmountUnit.SATOSHI);
            const { result } = await renderUseExchangeForm();
            await act(() => {
                result.current.setValue('sendAsset', usdcAsset);
                result.current.setValue('receiveAsset', btcAsset);
                store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
            });

            expect(result.current.getValues('receiveCryptoAmount')).toBe('89118');
        });

        it('should persist provider metadata to redux', async () => {
            await renderUseExchangeForm();
            await act(() => {
                store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
            });

            expect(selectTradingProviderMetadata(store.getState())).toBe(exchangeCexdirect);
        });

        describe('when quote is selected and new quotes are fetched', () => {
            let form: ExchangeFormType;

            beforeEach(async () => {
                const { result } = await renderUseExchangeForm();
                form = result.current;

                await act(() => {
                    store.dispatch(tradingExchangeActions.saveQuotes([...exchangeQuotes]));
                });
            });

            it('should select quote with same Rate and Provider', async () => {
                await act(() => {
                    form.setValue('quote', {
                        ...oneInchFusionPlusWithoutEip712SignDataQuote,
                        quoteId: '1inch-fusion-plus-outdated',
                    });
                });

                await act(() => {
                    store.dispatch(tradingExchangeActions.saveQuotes([...exchangeQuotes]));
                });

                expect(form.getValues('quote')).toEqual(
                    expect.objectContaining({
                        quoteId: '1inch-fusion-plus',
                    }),
                );
            });

            it('should select quote with same Rate when same provider is not available', async () => {
                await act(() => {
                    store.dispatch(
                        tradingExchangeActions.saveQuotes([...exchangeQuotes, oneInchFusionQuote]),
                    );
                });

                await act(() => {
                    form.setValue('quote', {
                        ...oneInchFusionQuote,
                        quoteId: '1inch-fusion-outdated',
                    });
                });

                await act(() => {
                    store.dispatch(tradingExchangeActions.saveQuotes([...exchangeQuotes]));
                });

                expect(form.getValues('quote')).toEqual(
                    expect.objectContaining({
                        quoteId: 'invity-dex',
                    }),
                );
            });

            it('should select floating quote when floating quote was previously selected', async () => {
                await act(() => {
                    form.setValue('quote', {
                        ...cexdirectFloatingQuote,
                        quoteId: 'cexdirect-floating-outdated',
                    });
                });

                await act(() => {
                    store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
                });

                expect(form.getValues('quote')).toEqual(
                    expect.objectContaining({
                        quoteId: 'cexdirect-floating',
                    }),
                );
            });
        });
    });

    describe('dex quote approval prefetch', () => {
        const dexQuoteWithDexTx = {
            ...invityDexQuote,
            dexTx: {
                from: '0x0000000000000000000000000000000000000000',
                to: '0xdef1c0ded9bec7f1a1670819833240f027b25eff',
                data: '0x095ea7b3000000000000000000000000def171fe48cf0115b1d80b88dc8eab59176fee570000000000000000000000000000000000000000000000000000000005f5e100',
                value: '0x0',
            },
        } as ExchangeTrade;

        const quotesRequest = {
            send: usdcAsset.cryptoId,
            receive: btcAsset.cryptoId,
            sendStringAmount: dexQuoteWithDexTx.sendStringAmount,
            receiveAddress: 'bc1qreceive',
        };

        it('should prefetch dex quote approval with the quotes request receive address', async () => {
            await renderUseExchangeForm();

            await act(async () => {
                store.dispatch(tradingExchangeActions.setTradingAccountKey(eth1AccountKey));
                store.dispatch(tradingExchangeActions.saveQuotes([dexQuoteWithDexTx]));
                store.dispatch(tradingExchangeActions.saveQuoteRequest(quotesRequest));
                await Promise.resolve();
            });

            expect(exchangeThunks.prefetchDexQuoteApprovalThunk).toHaveBeenCalledTimes(1);
            expect(exchangeThunks.prefetchDexQuoteApprovalThunk).toHaveBeenCalledWith(
                expect.objectContaining({
                    trade: expect.objectContaining({ quoteId: dexQuoteWithDexTx.quoteId }),
                    receiveAddress: quotesRequest.receiveAddress,
                }),
            );
        });

        it('should not prefetch dex quote approval when quotes request has no receive address', async () => {
            await renderUseExchangeForm();

            await act(async () => {
                store.dispatch(tradingExchangeActions.setTradingAccountKey(eth1AccountKey));
                store.dispatch(tradingExchangeActions.saveQuotes([dexQuoteWithDexTx]));
                store.dispatch(
                    tradingExchangeActions.saveQuoteRequest({
                        ...quotesRequest,
                        receiveAddress: undefined,
                    }),
                );
                await Promise.resolve();
            });

            expect(exchangeThunks.prefetchDexQuoteApprovalThunk).not.toHaveBeenCalled();
        });

        it('should not confirm the same dex quote repeatedly', async () => {
            await renderUseExchangeForm();

            await act(async () => {
                store.dispatch(tradingExchangeActions.setTradingAccountKey(eth1AccountKey));
                store.dispatch(tradingExchangeActions.saveQuotes([dexQuoteWithDexTx]));
                store.dispatch(tradingExchangeActions.saveQuoteRequest(quotesRequest));
                await Promise.resolve();
                store.dispatch(
                    tradingExchangeActions.saveQuotes([{ ...dexQuoteWithDexTx, rate: 0.0000089 }]),
                );
                await Promise.resolve();
            });

            expect(exchangeThunks.prefetchDexQuoteApprovalThunk).toHaveBeenCalledTimes(1);
        });
    });

    describe('sendAccount', () => {
        it('should be undefined by default', async () => {
            const { result } = await renderUseExchangeForm();

            expect(result.current.getValues('sendAccount')).toBeUndefined();
        });

        it('should update sendAccount value when account in redux store is changed', async () => {
            const { result } = await renderUseExchangeForm();

            await act(() => {
                store.dispatch(tradingExchangeActions.setTradingAccountKey(btc1AccountKey));
            });

            expect(result.current.getValues('sendAccount')).toEqual(btc1NormalAccount);
        });
    });

    describe('receiveAccount', () => {
        it('should be undefined by default', async () => {
            const { result } = await renderUseExchangeForm();

            expect(result.current.getValues('receiveAccount')).toBeUndefined();
        });

        it('should update receiveAccount value when account in redux store is changed', async () => {
            const { result } = await renderUseExchangeForm();

            await act(() => {
                store.dispatch(tradingExchangeActions.setReceiveAccountKey(btc1AccountKey));
            });

            expect(result.current.getValues('receiveAccount')).toEqual(
                expect.objectContaining({
                    account: btc1NormalAccount,
                }),
            );
        });

        it('should preselect receiveAccount when receiveAsset is selected', async () => {
            const { result } = await renderUseExchangeForm();

            await act(() => {
                result.current.setValue('receiveAsset', btcAsset);
            });

            await waitFor(() => {
                expect(result.current.getValues('receiveAccount')).toEqual(
                    expect.objectContaining({
                        account: btc1NormalAccount,
                    }),
                );
            });
        });
    });

    describe('validations', () => {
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
            const { result } = await renderUseExchangeForm();

            await act(() => {
                result.current.setValue('sendAsset', btcAsset);
                store.dispatch(tradingExchangeActions.setTradingAccountKey(btc1AccountKey));
                store.dispatch(
                    tradingExchangeActions.setAmountLimits({
                        minCrypto: '0.0001',
                        maxCrypto: '50',
                        currency: 'BTC',
                    }),
                );
                result.current.setValue('sendCryptoAmount', amount);
            });

            await act(() => result.current.trigger('sendCryptoAmount'));

            const { error, invalid } = result.current.getFieldState('sendCryptoAmount');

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
            const { result } = await renderUseExchangeForm();

            await act(() => {
                result.current.setValue('sendAsset', btcAsset);
                store.dispatch(tradingExchangeActions.setTradingAccountKey(btc1AccountKey));
                store.dispatch(
                    tradingExchangeActions.setAmountLimits({
                        minCrypto: '0.0001',
                        maxCrypto: '50',
                        currency: 'BTC',
                    }),
                );
                result.current.setValue('sendCryptoAmount', amount);
            });

            await act(() => result.current.trigger('sendCryptoAmount'));

            const { error, invalid } = result.current.getFieldState('sendCryptoAmount');

            expect(invalid).toBe(true);
            expect(error).toEqual(expect.objectContaining({ message: expectedValue }));
        });

        it('should correctly compute balance with SATS', async () => {
            store = getInitializedStore(PROTO.AmountUnit.SATOSHI);
            const { result } = await renderUseExchangeForm();

            await act(() => {
                store.dispatch(tradingExchangeActions.setTradingAccountKey(btc1AccountKey));
                result.current.setValue('sendAsset', btcAsset);
                result.current.setValue('sendCryptoAmount', '10000');
            });

            await act(() => result.current.trigger('sendCryptoAmount'));

            const { invalid } = result.current.getFieldState('sendCryptoAmount');

            expect(invalid).toBe(false);
        });

        it.each<[string, boolean]>([
            ['1', false],
            ['2', true],
        ])('should use correct balance for USDC and amount %s', async (amount, expectedInvalid) => {
            const { result } = await renderUseExchangeForm();

            await act(() => {
                store.dispatch(tradingExchangeActions.setTradingAccountKey(eth1AccountKey));
                result.current.setValue('sendAsset', usdcAsset);
                result.current.setValue('sendCryptoAmount', amount);
            });

            await act(() => result.current.trigger('sendCryptoAmount'));

            const { invalid } = result.current.getFieldState('sendCryptoAmount');

            expect(invalid).toBe(expectedInvalid);
        });

        it('should trigger validation once limits are loaded', async () => {
            await act(() => {
                store.dispatch(tradingExchangeActions.setAmountLimits(undefined));
                store.dispatch(tradingExchangeActions.setTradingAccountKey(btc1AccountKey));
            });

            const { result } = await renderUseExchangeForm();

            await act(() => {
                result.current.setValue('sendAsset', btcAsset);
                result.current.setValue('sendCryptoAmount', '10');
            });

            await act(async () => {
                store.dispatch(
                    tradingExchangeActions.setAmountLimits({
                        maxCrypto: '5',
                        currency: 'BTC',
                    }),
                );
                // allow to form.trigger validation to finish
                await Promise.resolve();
            });

            const { invalid } = result.current.getFieldState('sendCryptoAmount');

            expect(invalid).toBe(true);
        });

        it('should revalidate send amount against balance after switching send accounts', async () => {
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
                tradeType: 'exchange',
                overrides: {
                    device: {
                        selectedDevice: {
                            state: {
                                staticSessionId: accountDeviceState,
                            },
                        },
                    },
                    wallet: {
                        accounts: [richBtcAccount, poorBtcAccount],
                    },
                },
            });

            const { result } = await renderUseExchangeForm();

            await act(() => {
                store.dispatch(tradingExchangeActions.setTradingAccountKey(richBtcAccount.key));
                result.current.setValue('sendAsset', btcAsset);
                result.current.setValue('sendCryptoAmount', '0.005');
            });

            await act(() => result.current.trigger('sendCryptoAmount'));

            expect(result.current.getFieldState('sendCryptoAmount').invalid).toBe(false);

            await act(() => {
                store.dispatch(tradingExchangeActions.setTradingAccountKey(poorBtcAccount.key));
            });

            await waitFor(() => {
                const { invalid, error } = result.current.getFieldState('sendCryptoAmount');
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
                const { result } = await renderUseExchangeForm();

                await act(() => {
                    store.dispatch(tradingExchangeActions.saveQuotes([] as ExchangeTrade[]));
                    store.dispatch(tradingExchangeActions.setAmountLimits(undefined));
                });

                expect(result.current.getValues('generalAlert')).toBeUndefined();
            });

            it('should be set when empty quotes are fetched and no limits are set', async () => {
                const { result } = await renderUseExchangeForm();

                await act(() => {
                    store.dispatch(
                        tradingExchangeActions.saveQuoteRequest({
                            send: btcAsset.cryptoId,
                            receive: usdcAsset.cryptoId,
                            sendStringAmount: '1',
                        }),
                    );
                    store.dispatch(tradingExchangeActions.saveQuotes([] as ExchangeTrade[]));
                    store.dispatch(tradingExchangeActions.setAmountLimits(undefined));
                });

                expect(result.current.getValues('generalAlert')).toEqual(
                    getTranslation('moduleTrading.validators.noQuotes'),
                );
            });

            it('should be undefined when empty quotes are fetched and limits are set', async () => {
                const { result } = await renderUseExchangeForm();

                await act(() => {
                    store.dispatch(
                        tradingExchangeActions.saveQuoteRequest({
                            send: btcAsset.cryptoId,
                            receive: usdcAsset.cryptoId,
                            sendStringAmount: '1',
                        }),
                    );
                    store.dispatch(tradingExchangeActions.saveQuotes([] as ExchangeTrade[]));
                    store.dispatch(
                        tradingExchangeActions.setAmountLimits({
                            currency: 'BTC',
                            minCrypto: '0.0001',
                        }),
                    );
                });

                expect(result.current.getValues('generalAlert')).toBeUndefined();
            });

            it('should be undefined once quotes are fetched', async () => {
                const { result } = await renderUseExchangeForm();

                await act(() => {
                    store.dispatch(
                        tradingExchangeActions.saveQuoteRequest({
                            send: btcAsset.cryptoId,
                            receive: usdcAsset.cryptoId,
                            sendStringAmount: '1',
                        }),
                    );
                    store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
                    store.dispatch(tradingExchangeActions.setAmountLimits(undefined));
                });

                expect(result.current.getValues('generalAlert')).toBeUndefined();
            });

            it('should be cleared once quotes are fetched', async () => {
                const { result } = await renderUseExchangeForm();

                await act(() => {
                    store.dispatch(
                        tradingExchangeActions.saveQuoteRequest({
                            send: btcAsset.cryptoId,
                            receive: usdcAsset.cryptoId,
                            sendStringAmount: '1',
                        }),
                    );
                    store.dispatch(tradingExchangeActions.saveQuotes([] as ExchangeTrade[]));
                    store.dispatch(tradingExchangeActions.setAmountLimits(undefined));
                });

                await act(() => {
                    store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
                });

                expect(result.current.getValues('generalAlert')).toBeUndefined();
            });
        });
    });
});
