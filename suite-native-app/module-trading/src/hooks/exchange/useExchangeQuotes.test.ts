import { type Store } from '@reduxjs/toolkit';
import { type BtcSwapComposeTemplate, type CryptoId } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import {
    type HandleExchangeRequestThunkProps,
    type MinimalExchangeFormProps,
    TRADE_API_RELOAD_QUOTES_AFTER_SECONDS,
    deriveBitcoinSwapFromAddresses,
    tradingActions,
    tradingExchangeActions,
} from '@suite-common/trading';
import { type AccountsRootState, type WalletSettingsRootState } from '@suite-common/wallet-core';
import { type NativeAnalyticsDep, events } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { act, renderHookWithStoreProvider, waitFor } from '@suite-native/test-utils-store';
import {
    btc1NormalAccount,
    btcAsset,
    eth1NormalAccount,
    ethAsset,
    exchangeQuotes,
    getInfoCatalog,
    getInitializedTradingState,
    usdtAsset,
} from '@suite-native/trading-fixtures';
import { type TradingRootState } from '@suite-native/trading-state';
import { type ExchangeFormValues, type ReceiveAccount } from '@suite-native/trading-types';
import { PROTO } from '@trezor/connect';

import { useExchangeForm } from './useExchangeForm';
import { useExchangeQuotes } from './useExchangeQuotes';
import {
    createTradingTestQueryClient,
    createTradingTestStore,
} from '../../test-utils/tradingTestUtils';

type State = TradingRootState & AccountsRootState & WalletSettingsRootState;

const mockReport = jest.fn();
const services: NativeAnalyticsDep & QueryClientDep = {
    analytics: mockNativeAnalytics(mockReport),
    queryClient: createTradingTestQueryClient(),
};

jest.mock('@trezor/react-utils', () => {
    const originalModule = jest.requireActual('@trezor/react-utils');

    return {
        ...originalModule,
        useDebounce: () => (fn: () => unknown) => fn(),
    };
});

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    deriveBitcoinSwapFromAddresses: jest.fn(),
    exchangeThunks: {
        handleRequestThunk: (payload: unknown) => ({
            type: 'handleRequestThunkMock',
            payload,
        }),
    },
}));

const mockDeriveBitcoinSwapFromAddresses = jest.mocked(deriveBitcoinSwapFromAddresses);

const BTC_SWAP_COMPOSE_TEMPLATE: BtcSwapComposeTemplate = {
    extraOutputs: [{ type: 'opreturn', dataHex: 'aa' }],
};

describe('useExchangeQuotes', () => {
    const getInitializedStore = (bitcoinAmountUnit = PROTO.AmountUnit.BITCOIN) =>
        createTradingTestStore({
            tradeType: 'exchange',
            overrides: {
                wallet: {
                    trading: getInitializedTradingState(),
                    accounts: [btc1NormalAccount, eth1NormalAccount],
                    settings: {
                        bitcoinAmountUnit,
                    },
                },
            },
        });

    const renderUseExchangeQuotes = (
        store: Store<State>,
        btcSwapComposeTemplate?: BtcSwapComposeTemplate,
    ) =>
        renderHookWithStoreProvider(
            () => {
                const form = useExchangeForm();
                useExchangeQuotes(form);

                return { form };
            },
            {
                services: {
                    ...services,
                    store,
                    ...(btcSwapComposeTemplate && {
                        queryClient: createTradingTestQueryClient({
                            infoCatalog: {
                                ...getInfoCatalog(),
                                config: { btcSwapComposeTemplate },
                            },
                        }),
                    }),
                },
            },
        );

    beforeEach(() => {
        mockReport.mockClear();
        mockDeriveBitcoinSwapFromAddresses.mockReset();
        mockDeriveBitcoinSwapFromAddresses.mockResolvedValue(undefined);
    });

    it('should query quotes once all required data is selected', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store);
        const { form } = result.current;

        await act(async () => {
            form.setValue('sendAsset', btcAsset);
            form.setValue('receiveAsset', ethAsset);
            form.setValue('sendCryptoAmount', '0.1');
            await Promise.resolve();
        });

        expect(dispatchSpy).toHaveBeenCalledWith({
            type: 'handleRequestThunkMock',
            payload: {
                formValues: {
                    outputs: [{ amount: '0.1' }],
                    receiveCryptoSelect: { id: 'ethereum' as CryptoId },
                    sendCryptoSelect: { id: 'bitcoin' as CryptoId },
                } satisfies MinimalExchangeFormProps,
                network: expect.objectContaining({
                    tradeCryptoId: 'bitcoin',
                }),
                composeRequestCallback: expect.anything(),
                shouldSendInSats: false,
            },
        });
    });

    it('should respect sats setting', async () => {
        const store = getInitializedStore(PROTO.AmountUnit.SATOSHI);
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store);
        const { form } = result.current;

        await act(async () => {
            form.setValue('sendAsset', btcAsset);
            form.setValue('receiveAsset', ethAsset);
            form.setValue('sendCryptoAmount', '0.1');
            await Promise.resolve();
        });

        expect(dispatchSpy).toHaveBeenCalledWith({
            type: 'handleRequestThunkMock',
            payload: expect.objectContaining({ shouldSendInSats: true }),
        });
    });

    it.each<string>(['0', '-1'])(
        'should not query quotes when amount is zero or less',
        async amount => {
            const store = getInitializedStore();
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const { result } = await renderUseExchangeQuotes(store);
            const { form } = result.current;

            await act(async () => {
                form.setValue('sendAsset', btcAsset);
                form.setValue('receiveAsset', ethAsset);
                form.setValue('sendCryptoAmount', amount);
                // allow validations to run
                await Promise.resolve();
            });

            expect(dispatchSpy).not.toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'handleRequestThunkMock',
                }),
            );
        },
    );

    it('should not query quotes when form contains error', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store);
        const { form } = result.current;

        await act(async () => {
            form.setValue('sendAsset', btcAsset);
            form.setValue('receiveAsset', ethAsset);
            form.setValue('sendCryptoAmount', 'invalid', { shouldValidate: true });
            await form.trigger();
        });

        expect(dispatchSpy).not.toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'handleRequestThunkMock',
            }),
        );
    });

    it('should query quotes as soon as form contains no errors', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store);
        const { form } = result.current;

        await act(() => {
            form.setValue('sendAsset', btcAsset);
            form.setValue('receiveAsset', btcAsset);
            form.setValue('sendCryptoAmount', '10');
            form.setError('receiveAsset', {
                type: 'manual',
                message: 'VALIDATION_ERROR',
            });
        });

        await act(async () => {
            form.clearErrors();
            await form.trigger();
        });

        expect(dispatchSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'handleRequestThunkMock',
            }),
        );
    });

    it.each([
        ['minimum', { minCrypto: '0.001' }, '0.0005'],
        ['maximum', { maxCrypto: '0.002' }, '0.003'],
    ])(
        'should query quotes and keep the error when amount is outside the %s limit',
        async (_, limits, amount) => {
            const store = getInitializedStore();
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const { result } = await renderUseExchangeQuotes(store);
            const { form } = result.current;

            await act(async () => {
                store.dispatch(tradingExchangeActions.setTradingAccountKey(btc1NormalAccount.key));
                store.dispatch(
                    tradingExchangeActions.setAmountLimits({ currency: 'BTC', ...limits }),
                );
                form.setValue('sendAsset', btcAsset);
                form.setValue('receiveAsset', ethAsset);
                form.setValue('sendCryptoAmount', '0.0015');
                await form.trigger();
            });
            dispatchSpy.mockClear();

            await act(async () => {
                form.setValue('sendCryptoAmount', amount);
                await form.trigger();
            });

            expect(form.getFieldState('sendCryptoAmount').invalid).toBe(true);
            expect(dispatchSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'handleRequestThunkMock',
                    payload: expect.objectContaining({
                        formValues: expect.objectContaining({ outputs: [{ amount }] }),
                    }),
                }),
            );
        },
    );

    it('should clear exchange state on unmount', async () => {
        const store = getInitializedStore();
        store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { unmount } = await renderUseExchangeQuotes(store);

        await unmount();

        expect(dispatchSpy).toHaveBeenCalledWith({
            payload: undefined,
            type: 'tradingExchange/clearState',
        });
    });

    it.each<[keyof ExchangeFormValues, ExchangeFormValues[keyof ExchangeFormValues]]>([
        ['receiveAsset', usdtAsset],
        ['sendCryptoAmount', '0.2'],
        ['sendAccount', btc1NormalAccount],
        [
            'receiveAccount',
            {
                account: btc1NormalAccount,
                address: btc1NormalAccount.addresses!.unused[0],
            } satisfies ReceiveAccount,
        ],
    ])('should refetch quotes on %s value change', async (field, value) => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store);
        const { form } = result.current;

        await act(async () => {
            form.setValue('sendAsset', btcAsset);
            form.setValue('receiveAsset', ethAsset);
            form.setValue('sendCryptoAmount', '1');
            await Promise.resolve();
        });

        dispatchSpy.mockClear();

        await act(() => {
            form.setValue(field, value);
        });

        expect(dispatchSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'handleRequestThunkMock',
            }),
        );
    });

    it('should not re-fetch quotes for BTC when address is not selected', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store);
        const { form } = result.current;

        await act(async () => {
            form.setValue('sendAsset', btcAsset);
            form.setValue('receiveAsset', ethAsset);
            form.setValue('sendCryptoAmount', '1');
            await Promise.resolve();
        });

        dispatchSpy.mockClear();

        await act(() => {
            form.setValue('receiveAccount', {
                account: btc1NormalAccount,
            });
        });

        expect(dispatchSpy).not.toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'handleRequestThunkMock',
            }),
        );
    });

    it('should re-fetch quotes when re-fetch time elapsed', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store);
        const { form } = result.current;

        await act(async () => {
            form.setValue('sendAsset', btcAsset);
            form.setValue('receiveAsset', ethAsset);
            form.setValue('sendCryptoAmount', '1');
            await Promise.resolve();
        });

        dispatchSpy.mockClear();
        await act(() => {
            store.dispatch(
                tradingActions.setRefetchQuotesTimestamp(
                    Date.now() - TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000,
                ),
            );
        });

        await waitFor(() => {
            expect(dispatchSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'handleRequestThunkMock',
                }),
            );
        });
    });

    it('should not re-fetch quotes when re-fetch time elapsed but not all required data are available', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store);
        const { form } = result.current;

        await act(() => {
            form.setValue('sendAsset', btcAsset);
        });

        dispatchSpy.mockClear();
        await act(() => {
            store.dispatch(
                tradingActions.setRefetchQuotesTimestamp(
                    Date.now() - TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000,
                ),
            );
        });

        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 0));
        });

        expect(dispatchSpy).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: 'handleRequestThunkMock' }),
        );
    });

    it('should clear quotes when data in form becomes invalid', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store);
        const { form } = result.current;

        await act(async () => {
            form.setValue('sendAsset', btcAsset);
            form.setValue('receiveAsset', ethAsset);
            form.setValue('sendCryptoAmount', '1');
            await Promise.resolve();
        });
        // handleRequestThunk is mocked, add quotes manually
        await act(() => {
            store.dispatch(tradingExchangeActions.saveQuotes(exchangeQuotes));
        });

        dispatchSpy.mockClear();
        // clear some value to make form invalid
        await act(async () => {
            form.setValue('sendCryptoAmount', undefined);
            await Promise.resolve();
        });

        // The 2nd call ("trading/setCurrentProviderMetadata") is out of scope of this test,
        // we care only about the "tradingBuy/clearQuotesAndQuotesRequest" call.
        expect(dispatchSpy).toHaveBeenCalledTimes(2);
        expect(dispatchSpy).toHaveBeenNthCalledWith(1, {
            payload: undefined,
            type: 'tradingExchange/clearQuotesAndQuotesRequest',
        });
        expect(store.getState().wallet.trading.exchange.quotes).toEqual([]);
    });

    it('should fill send and receive account when querying quotes if available', async () => {
        const ethAccount = eth1NormalAccount;
        const btcAccount = btc1NormalAccount;
        const store = getInitializedStore();

        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store);
        const { form } = result.current;

        const receiveAccount: ReceiveAccount = {
            account: btcAccount,
            address: {
                address: 'btc-receive-address',
                path: "m/44'/0'/0'/0/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
        };

        await act(async () => {
            form.setValue('sendAsset', ethAsset);
            form.setValue('receiveAsset', btcAsset);
            form.setValue('sendCryptoAmount', '1');
            form.setValue('receiveAccount', receiveAccount);
            form.setValue('sendAccount', ethAccount);
            await Promise.resolve();
        });

        expect(dispatchSpy).toHaveBeenCalledWith({
            type: 'handleRequestThunkMock',
            payload: {
                formValues: {
                    outputs: [{ amount: '1' }],
                    sendCryptoSelect: { id: 'ethereum' as CryptoId },
                    receiveCryptoSelect: { id: 'bitcoin' as CryptoId },
                    fromAddress: ethAccount.descriptor,
                    receiveAddress: 'btc-receive-address',
                    receiveAccountKey: btcAccount.key,
                } satisfies MinimalExchangeFormProps,
                network: expect.objectContaining({ tradeCryptoId: 'ethereum' }),
                composeRequestCallback: expect.anything(),
                shouldSendInSats: false,
            },
        });
    });

    it('should resolve the quotes request fromAddress from the input addresses of a bitcoin swap', async () => {
        mockDeriveBitcoinSwapFromAddresses.mockResolvedValue({
            addresses: ['input-address-1', 'input-address-2'],
            amount: '100000',
        });
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseExchangeQuotes(store, BTC_SWAP_COMPOSE_TEMPLATE);
        const { form } = result.current;

        await act(async () => {
            form.setValue('sendAsset', btcAsset);
            form.setValue('receiveAsset', ethAsset);
            form.setValue('sendCryptoAmount', '0.001');
            form.setValue('sendAccount', btc1NormalAccount);
            await Promise.resolve();
        });

        const quoteRequestPayloads = dispatchSpy.mock.calls
            .map(([action]) => action as { type?: string; payload?: unknown })
            .filter(action => action.type === 'handleRequestThunkMock')
            .map(action => action.payload as HandleExchangeRequestThunkProps);
        const resolveFromAddress = quoteRequestPayloads.at(-1)?.resolveFromAddress;

        await expect(resolveFromAddress?.()).resolves.toBe('input-address-1;input-address-2');
        expect(mockDeriveBitcoinSwapFromAddresses).toHaveBeenCalledWith(
            expect.objectContaining({
                account: btc1NormalAccount,
                sendStringAmount: '0.001',
                btcSwapComposeTemplate: BTC_SWAP_COMPOSE_TEMPLATE,
            }),
        );
    });

    describe('analytics', () => {
        const renderUseExchangeQuotesWithFilledForm = async (store: Store<State>) => {
            const { result } = await renderUseExchangeQuotes(store);
            const { form } = result.current;

            mockReport.mockClear();

            await act(async () => {
                form.setValue('sendAsset', btcAsset);
                form.setValue('receiveAsset', ethAsset);
                form.setValue('sendCryptoAmount', '1');
                await Promise.resolve(); // flush effects → fetchQuotes called
                await Promise.resolve(); // flush fetchQuotes first await
                await Promise.resolve(); // flush waitForPromiseAndReport → analytics fires
            });
        };

        it('should report when quotes are fetched', async () => {
            const store = getInitializedStore();
            jest.spyOn(store, 'dispatch').mockImplementation(() =>
                Promise.resolve({
                    meta: {
                        requestStatus: 'fulfilled',
                        requestId: 'test-request-id',
                    },
                    payload: exchangeQuotes,
                    type: '@trading-exchange/thunk/handleRequest/fulfilled',
                }),
            );

            await renderUseExchangeQuotesWithFilledForm(store);

            expect(mockReport).toHaveBeenCalledWith({
                type: events.tradingQuoteReceivedEvent.name,
                payload: {
                    type: 'exchange',
                },
            });
        });

        it('should not report when empty quotes are returned', async () => {
            const store = getInitializedStore();
            jest.spyOn(store, 'dispatch').mockImplementation(() =>
                Promise.resolve({
                    meta: {
                        requestStatus: 'fulfilled',
                        requestId: 'test-request-id',
                    },
                    payload: [],
                    type: '@trading-exchange/thunk/handleRequest/fulfilled',
                }),
            );

            await renderUseExchangeQuotesWithFilledForm(store);

            expect(mockReport).not.toHaveBeenCalledWith(
                expect.objectContaining({ type: events.tradingQuoteReceivedEvent.name }),
            );
        });

        it('should not report when handleRequestThunk rejected', async () => {
            const store = getInitializedStore();
            jest.spyOn(store, 'dispatch').mockImplementation(() =>
                Promise.resolve({
                    meta: {
                        requestStatus: 'rejected',
                        requestId: 'test-request-id',
                    },
                    payload: exchangeQuotes,
                    type: '@trading-exchange/thunk/handleRequest/rejected',
                }),
            );

            await renderUseExchangeQuotesWithFilledForm(store);

            expect(mockReport).not.toHaveBeenCalledWith(
                expect.objectContaining({ type: events.tradingQuoteReceivedEvent.name }),
            );
        });
    });
});
