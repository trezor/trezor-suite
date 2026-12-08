import { type Resolver, useForm, useWatch } from 'react-hook-form';

import { act, waitFor } from '@testing-library/react';
import { type CryptoId, type SellFiatTrade } from 'invity-api';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    type TradingAssetSellOption,
    type TradingSellFormProps,
    sellInitialState,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { type Network, getNetwork, toNetworkSymbolNonTestnet } from '@suite-common/wallet-config';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { type WithServices } from '@trezor/redux-utils';

import { TRADING_CRYPTO_LIMITS_RULE } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputFiatCrypto/tradingFormInputFiatCryptoRules';

import { useSellQuotes } from './useSellQuotes';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import { DEBOUNCE_DELAY_MS } from '../common/useTradingQuoteRequest';

const btcSymbol = toNetworkSymbolNonTestnet('btc');

const QUOTES: SellFiatTrade[] = [
    {
        paymentMethod: 'bankTransfer',
        paymentMethodName: 'Bank transfer',
        exchange: 'provider-1',
        rate: 2,
    },
    {
        paymentMethod: 'creditCard',
        paymentMethodName: 'Credit card',
        exchange: 'provider-2',
        rate: 1,
    },
];

const mockAbort = jest.fn();
const mockHandleRequest = jest.fn((payload: unknown) => {
    const thunk = () => ({ abort: mockAbort, unwrap: () => Promise.resolve(QUOTES) });

    return Object.assign(thunk, { payload });
});
const mockClearQuotes = jest.fn();

jest.mock('@suite-common/trading', () => {
    const actual = jest.requireActual('@suite-common/trading');

    return {
        ...actual,
        sellThunks: {
            ...actual.sellThunks,
            handleRequestThunk: (payload: unknown) => mockHandleRequest(payload),
        },
        tradingSellActions: {
            ...actual.tradingSellActions,
            clearQuotes: () => {
                mockClearQuotes();

                return actual.tradingSellActions.clearQuotes();
            },
        },
    };
});

const SEND_CRYPTO_SELECT: TradingAssetSellOption = {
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
};

const VALID_DEFAULTS: TradingSellFormProps = {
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
    sendCryptoSelect: SEND_CRYPTO_SELECT,
    amountInCrypto: true,
    paymentMethod: undefined,
    provider: undefined,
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

const NO_REFETCH_WAIT_MS = DEBOUNCE_DELAY_MS + 200;

// The quote request is debounced by half a second; advancing fake timers keeps these tests from
// sleeping through every debounce they exercise.
const wait = (ms: number) =>
    act(() => {
        jest.advanceTimersByTime(ms);
    });

type RenderSellQuotesOptions = {
    resolver?: Resolver<TradingSellFormProps>;
    validateAmount?: (sendCryptoSelect: TradingAssetSellOption | undefined) => true | string;
};

const renderSellQuotes = (
    defaultValues: TradingSellFormProps,
    { resolver, validateAmount }: RenderSellQuotesOptions = {},
) => {
    const initialProps: { currentNetwork: Network | undefined } = {
        currentNetwork: getNetwork(btcSymbol),
    };
    const report = jest.fn();
    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep>,
        MockSuiteState
    >({
        preloadedState: {
            wallet: {
                trading: {
                    ...tradingInitialState,
                    sell: { ...sellInitialState, quotes: QUOTES },
                },
            },
        },
        services: () => ({ analytics: mockDesktopAnalytics(report) }),
    });

    const rendered = renderHookWithStoreProvider(
        ({ currentNetwork }) => {
            const methods = useForm<TradingSellFormProps>({
                mode: 'onChange',
                defaultValues,
                resolver,
            });
            const sendCryptoSelect = useWatch({
                control: methods.control,
                name: 'sendCryptoSelect',
            });

            if (validateAmount) {
                methods.register('outputs.0.amount', {
                    validate: () => validateAmount(sendCryptoSelect),
                });
            }

            useSellQuotes({
                methods,
                network: currentNetwork,
                shouldSendInSats: false,
                composeRequestCallback: jest.fn(),
            });

            return methods;
        },
        { services, initialProps },
    );

    return { ...rendered, report };
};

describe('useSellQuotes', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        mockHandleRequest.mockClear();
        mockAbort.mockClear();
        mockClearQuotes.mockClear();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('dispatches a quotes request after the debounce when the form is valid', async () => {
        const { result } = renderSellQuotes(VALID_DEFAULTS);

        await act(async () => {
            await result.current.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        expect(mockHandleRequest).toHaveBeenCalledWith(
            expect.objectContaining({
                network: expect.objectContaining({ symbol: 'btc' }),
                shouldSendInSats: false,
            }),
        );
    });

    it('auto-selects the best quote payment method when none is selected', async () => {
        const { result } = renderSellQuotes(VALID_DEFAULTS);

        await act(async () => {
            await result.current.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
        await waitFor(() =>
            expect(result.current.getValues('paymentMethod')).toEqual({
                value: 'bankTransfer',
                label: 'Bank transfer',
            }),
        );
    });

    it('refetches immediately (without the debounce) when a select field changes', async () => {
        const { result } = renderSellQuotes(VALID_DEFAULTS);

        await act(async () => {
            await result.current.trigger();
        });
        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        await act(async () => {
            result.current.setValue('outputs.0.currency', { value: 'eur', label: 'EUR' });
            await result.current.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(2), { timeout: 200 });
    });

    it('does not refetch on an output-fiat edit but does on the synced output-amount edit', async () => {
        const { result } = renderSellQuotes(VALID_DEFAULTS);

        await act(async () => {
            await result.current.trigger();
        });
        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        await act(async () => {
            result.current.setValue('outputs.0.fiat', '99');
            await result.current.trigger();
        });
        await wait(NO_REFETCH_WAIT_MS);
        expect(mockHandleRequest).toHaveBeenCalledTimes(1);
        expect(mockAbort).not.toHaveBeenCalled();

        await act(async () => {
            result.current.setValue('outputs.0.amount', '0.003');
            await result.current.trigger();
        });
        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(2), { timeout: 1500 });
    });

    it('does not refetch when only a non-key field (provider) changes', async () => {
        const { result } = renderSellQuotes(VALID_DEFAULTS);

        await act(async () => {
            await result.current.trigger();
        });
        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        await act(async () => {
            result.current.setValue('provider', 'provider-2');
            await result.current.trigger();
        });
        await wait(NO_REFETCH_WAIT_MS);

        expect(mockHandleRequest).toHaveBeenCalledTimes(1);
    });

    it('refetches after the amount side flips to fiat even when both sides hold the same value', async () => {
        const { result } = renderSellQuotes({
            ...VALID_DEFAULTS,
            outputs: VALID_DEFAULTS.outputs.map(output => ({ ...output, fiat: '0.0015' })),
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        act(() => {
            result.current.setValue('amountInCrypto', false);
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(2), { timeout: 1500 });
        expect(mockHandleRequest).toHaveBeenLastCalledWith(
            expect.objectContaining({
                formValues: expect.objectContaining({ amountInCrypto: false }),
            }),
        );
    });

    it('aborts and stops requesting when the active amount is cleared', async () => {
        const { result } = renderSellQuotes(VALID_DEFAULTS);

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        act(() => {
            result.current.setValue('outputs.0.amount', '');
        });
        await wait(NO_REFETCH_WAIT_MS);

        expect(mockAbort).toHaveBeenCalledTimes(1);
        expect(mockHandleRequest).toHaveBeenCalledTimes(1);
    });

    it('reports the input the amount was entered in with the received quotes', async () => {
        const { result, report } = renderSellQuotes(VALID_DEFAULTS);

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
        expect(report).toHaveBeenCalledWith({
            type: events.tradeReceivedQuotesEvent.name,
            payload: { type: 'sell', count: QUOTES.length, input: undefined },
        });

        act(() => {
            result.current.setValue('amountInputSource', 'base-currency');
            result.current.setValue('outputs.0.amount', '0.003');
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(2), { timeout: 1500 });
        await waitFor(() =>
            expect(report).toHaveBeenLastCalledWith({
                type: events.tradeReceivedQuotesEvent.name,
                payload: { type: 'sell', count: QUOTES.length, input: 'base-currency' },
            }),
        );
    });

    it('fetches while the active amount has only an amount limit error', async () => {
        const limitResolver: Resolver<TradingSellFormProps> = () => ({
            values: {},
            errors: {
                outputs: [{ amount: { type: TRADING_CRYPTO_LIMITS_RULE, message: 'minimum' } }],
            },
        });
        const { result } = renderSellQuotes(VALID_DEFAULTS, { resolver: limitResolver });

        await act(async () => {
            await result.current.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
        expect(result.current.getFieldState('outputs.0.amount').invalid).toBe(true);
    });

    it('fetches despite an invalid field outside the active amount (custom fee)', async () => {
        const invalidFeeResolver: Resolver<TradingSellFormProps> = () => ({
            values: {},
            errors: { feePerUnit: { type: 'manual', message: 'invalid' } },
        });
        const { result } = renderSellQuotes(VALID_DEFAULTS, { resolver: invalidFeeResolver });

        await act(async () => {
            await result.current.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
    });

    it('clears quotes eagerly when the network becomes undefined', async () => {
        const { rerender } = renderSellQuotes(VALID_DEFAULTS);

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
        expect(mockClearQuotes).not.toHaveBeenCalled();

        rerender({ currentNetwork: undefined });

        await waitFor(() => expect(mockClearQuotes).toHaveBeenCalled());
    });

    it('refetches with the rules of the newly selected send asset', async () => {
        const { result } = renderSellQuotes(VALID_DEFAULTS, {
            validateAmount: sendCryptoSelect =>
                sendCryptoSelect?.id !== SEND_CRYPTO_SELECT.id || 'insufficient',
        });

        await wait(NO_REFETCH_WAIT_MS);
        expect(mockHandleRequest).not.toHaveBeenCalled();

        act(() => {
            result.current.setValue('sendCryptoSelect', {
                ...SEND_CRYPTO_SELECT,
                id: 'litecoin' as CryptoId,
            });
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
    });
});
