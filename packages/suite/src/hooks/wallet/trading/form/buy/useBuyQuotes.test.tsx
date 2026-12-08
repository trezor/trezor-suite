import { type Resolver, useForm } from 'react-hook-form';

import { act, waitFor } from '@testing-library/react';
import type { BuyTrade, CryptoId } from 'invity-api';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    type TradingAssetOption,
    type TradingBuyFormProps,
    type TradingCountryOption,
    buyInitialState,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { getNetwork } from '@suite-common/wallet-config';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { TRADING_FIAT_MIN_RULE } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputFiatCrypto/tradingFormInputFiatCryptoRules';

import { useBuyQuotes } from './useBuyQuotes';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import { DEBOUNCE_DELAY_MS } from '../common/useTradingQuoteRequest';

const btcSymbol = asNetworkSymbol('btc');

const QUOTES: BuyTrade[] = [
    {
        paymentMethod: 'creditCard',
        paymentMethodName: 'Credit card',
        exchange: 'provider-1',
        rate: 1,
    },
    {
        paymentMethod: 'bankTransfer',
        paymentMethodName: 'Bank transfer',
        exchange: 'provider-2',
        rate: 2,
    },
];

const mockAbort = jest.fn();
const mockHandleRequest = jest.fn((payload: unknown) => {
    const thunk = () => ({ abort: mockAbort, unwrap: () => Promise.resolve(QUOTES) });

    return Object.assign(thunk, { payload });
});

jest.mock('@suite-common/trading', () => {
    const actual = jest.requireActual('@suite-common/trading');

    return {
        ...actual,
        buyThunks: {
            ...actual.buyThunks,
            handleRequestThunk: (payload: unknown) => mockHandleRequest(payload),
        },
    };
});

const VALID_DEFAULTS: TradingBuyFormProps = {
    fiatInput: '100',
    cryptoInput: '',
    currencySelect: { value: 'eur', label: 'EUR' },
    cryptoSelect: { id: 'bitcoin' as CryptoId, networkSymbol: btcSymbol } as TradingAssetOption,
    countrySelect: { value: 'DE', label: 'Germany' } as TradingCountryOption,
    countrySubdivisionSelect: undefined,
    paymentMethod: undefined,
    provider: undefined,
    amountInCrypto: false,
    receiveAddress: 'bc1qreceive',
};

const NO_REFETCH_WAIT_MS = DEBOUNCE_DELAY_MS + 200;

// The quote request is debounced by half a second; advancing fake timers keeps these tests from
// sleeping through every debounce they exercise.
const wait = (ms: number) =>
    act(() => {
        jest.advanceTimersByTime(ms);
    });

type RenderBuyQuotesOptions = {
    resolver?: Resolver<TradingBuyFormProps>;
};

const renderBuyQuotes = (
    defaultValues: TradingBuyFormProps,
    { resolver }: RenderBuyQuotesOptions = {},
) => {
    const report = jest.fn();
    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep>,
        MockSuiteState
    >({
        preloadedState: {
            wallet: {
                trading: {
                    ...tradingInitialState,
                    buy: { ...buyInitialState, quotes: QUOTES },
                },
            },
        },
        services: () => ({ analytics: mockDesktopAnalytics(report) }),
    });

    const rendered = renderHookWithStoreProvider(
        () => {
            const methods = useForm<TradingBuyFormProps>({
                mode: 'onChange',
                defaultValues,
                resolver,
            });
            useBuyQuotes({ methods, network: getNetwork(btcSymbol), shouldSendInSats: false });

            return methods;
        },
        { services },
    );

    return { ...rendered, report };
};

describe('useBuyQuotes', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        mockHandleRequest.mockClear();
        mockAbort.mockClear();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('dispatches a quotes request after the debounce when the form is valid', async () => {
        const { result } = renderBuyQuotes(VALID_DEFAULTS);

        await act(async () => {
            await result.current.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        expect(mockHandleRequest).toHaveBeenCalledWith(
            expect.objectContaining({
                formValues: expect.objectContaining({ fiatInput: '100' }),
                network: expect.objectContaining({ symbol: 'btc' }),
                shouldSendInSats: false,
            }),
        );
    });

    it('auto-selects the best quote payment method when none is selected', async () => {
        const { result } = renderBuyQuotes(VALID_DEFAULTS);

        await act(async () => {
            await result.current.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
        await waitFor(() =>
            expect(result.current.getValues('paymentMethod')).toEqual({
                value: 'creditCard',
                label: 'Credit card',
            }),
        );
    });

    it('refetches immediately (without the debounce) when a select field changes', async () => {
        const { result } = renderBuyQuotes(VALID_DEFAULTS);

        await act(async () => {
            await result.current.trigger();
        });
        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        await act(async () => {
            result.current.setValue('currencySelect', { value: 'usd', label: 'USD' });
            await result.current.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(2), { timeout: 200 });
    });

    it('debounces the refetch when an amount field changes', async () => {
        const { result } = renderBuyQuotes(VALID_DEFAULTS);

        await act(async () => {
            await result.current.trigger();
        });
        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        await act(async () => {
            result.current.setValue('fiatInput', '200');
            await result.current.trigger();
        });

        await wait(150);
        expect(mockHandleRequest).toHaveBeenCalledTimes(1);

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(2), { timeout: 1500 });
    });

    it('reports the input the amount was entered in with the received quotes', async () => {
        const { result, report } = renderBuyQuotes(VALID_DEFAULTS);

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        act(() => {
            result.current.setValue('amountInputSource', 'fiat');
            result.current.setValue('fiatInput', '200');
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(2), { timeout: 1500 });
        await waitFor(() =>
            expect(report).toHaveBeenLastCalledWith({
                type: events.tradeReceivedQuotesEvent.name,
                payload: { type: 'buy', count: QUOTES.length, input: 'fiat' },
            }),
        );
    });

    it('ignores the derived crypto input while fiat is the active side', async () => {
        const { result } = renderBuyQuotes(VALID_DEFAULTS);

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        act(() => {
            result.current.setValue('cryptoInput', '0.5');
        });
        await wait(NO_REFETCH_WAIT_MS);

        expect(mockHandleRequest).toHaveBeenCalledTimes(1);
        expect(mockAbort).not.toHaveBeenCalled();
    });

    it('refetches once when the crypto input is written and the amount side flips', async () => {
        const { result } = renderBuyQuotes(VALID_DEFAULTS);

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        act(() => {
            result.current.setValue('cryptoInput', '0.5');
            result.current.setValue('amountInCrypto', true);
            result.current.setValue('fiatInput', '');
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(2), { timeout: 1500 });
        await wait(NO_REFETCH_WAIT_MS);

        expect(mockHandleRequest).toHaveBeenCalledTimes(2);
        expect(mockHandleRequest).toHaveBeenLastCalledWith(
            expect.objectContaining({
                formValues: expect.objectContaining({
                    cryptoInput: '0.5',
                    fiatInput: '',
                    amountInCrypto: true,
                }),
            }),
        );
    });

    it('does not refetch when only a non-key field (provider) changes', async () => {
        const { result } = renderBuyQuotes(VALID_DEFAULTS);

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

    it('does not fetch while the active amount is invalid', async () => {
        const invalidResolver: Resolver<TradingBuyFormProps> = () => ({
            values: {},
            errors: { fiatInput: { type: 'manual', message: 'invalid' } },
        });
        const { result } = renderBuyQuotes(VALID_DEFAULTS, { resolver: invalidResolver });

        await act(async () => {
            await result.current.trigger();
        });
        await wait(NO_REFETCH_WAIT_MS);

        expect(mockHandleRequest).not.toHaveBeenCalled();
    });

    it('fetches while the active amount has only an amount limit error', async () => {
        const limitResolver: Resolver<TradingBuyFormProps> = () => ({
            values: {},
            errors: { fiatInput: { type: TRADING_FIAT_MIN_RULE, message: 'minimum' } },
        });
        const { result } = renderBuyQuotes(VALID_DEFAULTS, { resolver: limitResolver });

        await act(async () => {
            await result.current.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
        expect(result.current.getFieldState('fiatInput').invalid).toBe(true);
    });

    it('fetches while only the inactive amount is invalid', async () => {
        const invalidResolver: Resolver<TradingBuyFormProps> = () => ({
            values: {},
            errors: { cryptoInput: { type: 'manual', message: 'invalid' } },
        });
        renderBuyQuotes(VALID_DEFAULTS, { resolver: invalidResolver });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
    });
});
