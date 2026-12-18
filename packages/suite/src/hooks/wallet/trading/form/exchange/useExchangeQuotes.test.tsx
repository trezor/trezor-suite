import { type Resolver, useForm } from 'react-hook-form';

import { act, waitFor } from '@testing-library/react';
import { type CryptoId, type ExchangeTrade } from 'invity-api';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { mockAddressValidator } from '@suite-common/address/mocks';
import { type AddressValidatorDep } from '@suite-common/networks';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { toTokenAddress } from '@suite-common/tokens';
import {
    TRADING_EXCHANGE_FORM_CEX,
    TRADING_EXCHANGE_FORM_DEX,
    type TradingAssetOption,
    type TradingAssetSellOption,
    type TradingExchangeFormProps,
} from '@suite-common/trading';
import { type Network, getNetwork, toNetworkSymbolNonTestnet } from '@suite-common/wallet-config';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { settlePendingUpdates } from '#src/support/test-utils/hooksHelper';
import { TRADING_CRYPTO_LIMITS_RULE } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputFiatCrypto/tradingFormInputFiatCryptoRules';

import { useExchangeQuotes } from './useExchangeQuotes';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';

const btcSymbol = toNetworkSymbolNonTestnet('btc');
const ethSymbol = toNetworkSymbolNonTestnet('eth');

const QUOTES: ExchangeTrade[] = [
    { exchange: 'provider-1', send: 'bitcoin' as CryptoId, receive: 'ethereum' as CryptoId },
];

const DEX_QUOTE: ExchangeTrade = {
    exchange: 'dex-provider',
    send: 'bitcoin' as CryptoId,
    receive: 'ethereum' as CryptoId,
    isDex: true,
};

const CEX_QUOTE: ExchangeTrade = {
    exchange: 'cex-provider',
    send: 'bitcoin' as CryptoId,
    receive: 'ethereum' as CryptoId,
    isDex: false,
};

const mockAbort = jest.fn();
const mockHandleRequest = jest.fn((payload: unknown) => {
    const thunk = () => ({ abort: mockAbort, unwrap: () => Promise.resolve(QUOTES) });

    return Object.assign(thunk, { payload });
});
const mockSaveSelectedQuote = jest.fn();
const addressValidator = mockAddressValidator({ isAddressValid: jest.fn(() => true) });

jest.mock('@suite-common/trading', () => {
    const actual = jest.requireActual('@suite-common/trading');

    return {
        ...actual,
        exchangeThunks: {
            ...actual.exchangeThunks,
            handleRequestThunk: (payload: unknown) => mockHandleRequest(payload),
        },
        tradingExchangeActions: {
            ...actual.tradingExchangeActions,
            saveSelectedQuote: (payload: unknown) => {
                mockSaveSelectedQuote(payload);

                return actual.tradingExchangeActions.saveSelectedQuote(payload);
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

const ETH_SEND_CRYPTO_SELECT: TradingAssetSellOption = {
    id: 'ethereum' as CryptoId,
    isNativeToken: true,
    name: 'Ethereum',
    coingeckoId: 'ethereum',
    contractAddress: null,
    symbol: ethSymbol,
    displaySymbol: 'ETH',
    networkName: 'Ethereum',
    networkSymbol: ethSymbol,
    accountKey: mockAccountKey({ descriptor: '0xsender', symbol: ethSymbol }),
};

const USDT_SEND_CRYPTO_SELECT: TradingAssetSellOption = {
    id: 'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId,
    isNativeToken: false,
    name: 'Tether USD',
    coingeckoId: 'ethereum',
    contractAddress: toTokenAddress('0xdac17f958d2ee523a2206206994597c13d831ec7'),
    symbol: 'usdt',
    displaySymbol: 'USDT',
    networkName: 'Ethereum',
    networkSymbol: ethSymbol,
    accountKey: mockAccountKey({ descriptor: '0xsender', symbol: ethSymbol }),
};

const RECEIVE_CRYPTO_SELECT: TradingAssetOption = {
    id: 'ethereum' as CryptoId,
    isNativeToken: true,
    name: 'Ethereum',
    coingeckoId: 'ethereum',
    contractAddress: null,
    symbol: ethSymbol,
    displaySymbol: 'ETH',
    networkName: 'Ethereum',
    networkSymbol: ethSymbol,
};

const VALID_DEFAULTS: TradingExchangeFormProps = {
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
    sendCryptoSelect: SEND_CRYPTO_SELECT,
    receiveCryptoSelect: RECEIVE_CRYPTO_SELECT,
    amountInCrypto: true,
    rateType: 'floating',
    exchangeType: TRADING_EXCHANGE_FORM_CEX,
    exchangeComparatorKycFilter: 'all',
    exchangeComparatorRateFilter: 'all',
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

// The quote request is debounced by half a second; advancing fake timers keeps these tests from
// sleeping through every debounce they exercise.
const wait = (ms: number) =>
    act(() => {
        jest.advanceTimersByTime(ms);
    });

const renderExchangeQuotes = (
    defaultValues: TradingExchangeFormProps,
    options: {
        network?: Network;
        fromAddress?: string;
        receiveAddress?: string;
        receiveAccountKey?: ReturnType<typeof mockAccountKey>;
        receiveAccountSymbol?: NetworkSymbol;
        quotes?: ExchangeTrade[];
        resolver?: Resolver<TradingExchangeFormProps>;
        isDexOnly?: boolean;
    } = {},
) => {
    const {
        fromAddress,
        receiveAddress,
        receiveAccountKey,
        receiveAccountSymbol,
        quotes = [],
        resolver,
        isDexOnly,
    } = options;
    const network = 'network' in options ? options.network : getNetwork(btcSymbol);
    const report = jest.fn();
    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep & { networks: AddressValidatorDep }>,
        MockSuiteState
    >({
        preloadedState: {
            wallet: {
                trading: {
                    quoteRefetchingState: { status: 'idle', lastFetchTimestamp: null },
                    exchange: { quotes },
                },
            },
        },
        services: () => ({
            networks: { addressValidator },
            analytics: mockDesktopAnalytics(report),
        }),
    });

    const rendered = renderHookWithStoreProvider(
        ({ currentNetwork, currentReceiveAccountKey }) => {
            const methods = useForm<TradingExchangeFormProps>({
                mode: 'onChange',
                defaultValues,
                resolver,
            });

            const quotes = useExchangeQuotes({
                methods,
                network: currentNetwork,
                shouldSendInSats: false,
                fromAddress,
                receiveAddress,
                receiveAccountKey: currentReceiveAccountKey,
                receiveAccountSymbol,
                composeRequestCallback: jest.fn(),
                isDexOnly,
            });

            return { methods, quotes };
        },
        {
            services,
            initialProps: {
                currentNetwork: network,
                currentReceiveAccountKey: receiveAccountKey,
            },
        },
    );

    return { ...rendered, report };
};

describe('useExchangeQuotes', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        mockHandleRequest.mockClear();
        mockAbort.mockClear();
        mockSaveSelectedQuote.mockClear();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('dispatches a quotes request after the debounce when the form is valid', async () => {
        const { result } = renderExchangeQuotes(VALID_DEFAULTS, { receiveAddress: '0xreceive' });

        await act(async () => {
            await result.current.methods.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        expect(mockHandleRequest).toHaveBeenCalledWith(
            expect.objectContaining({
                formValues: expect.objectContaining({ receiveAddress: '0xreceive' }),
                network: expect.objectContaining({ symbol: 'btc' }),
                shouldSendInSats: false,
            }),
        );
    });

    it('fetches while the amount has only an amount limit error', async () => {
        const limitResolver: Resolver<TradingExchangeFormProps> = () => ({
            values: {},
            errors: {
                outputs: [{ amount: { type: TRADING_CRYPTO_LIMITS_RULE, message: 'minimum' } }],
            },
        });
        const { result } = renderExchangeQuotes(VALID_DEFAULTS, {
            receiveAddress: '0xreceive',
            resolver: limitResolver,
        });

        await act(async () => {
            await result.current.methods.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
        expect(result.current.methods.getFieldState('outputs.0.amount').invalid).toBe(true);
    });

    it('sends the account sender address even when the form has none', async () => {
        const { result } = renderExchangeQuotes(
            { ...VALID_DEFAULTS, fromAddress: undefined },
            { fromAddress: '0xsender', receiveAddress: '0xreceive' },
        );

        await act(async () => {
            await result.current.methods.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        expect(mockHandleRequest).toHaveBeenCalledWith(
            expect.objectContaining({
                formValues: expect.objectContaining({ fromAddress: '0xsender' }),
            }),
        );
    });

    it('reports the input the amount was entered in with the received quotes', async () => {
        const { result, report } = renderExchangeQuotes(VALID_DEFAULTS, {
            receiveAddress: '0xreceive',
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        act(() => {
            result.current.methods.setValue('amountInputSource', 'fraction');
            result.current.methods.setValue('outputs.0.amount', '0.5');
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(2), { timeout: 1500 });
        await waitFor(() =>
            expect(report).toHaveBeenLastCalledWith({
                type: events.tradeReceivedQuotesEvent.name,
                payload: { type: 'exchange', count: QUOTES.length, input: 'fraction' },
            }),
        );
    });

    it('clears the selected quote when the receive crypto changes', async () => {
        const { result } = renderExchangeQuotes(VALID_DEFAULTS, { receiveAddress: '0xreceive' });

        expect(mockSaveSelectedQuote).not.toHaveBeenCalled();

        await act(async () => {
            result.current.methods.setValue('receiveCryptoSelect', {
                ...RECEIVE_CRYPTO_SELECT,
                id: 'solana' as CryptoId,
            });
            // Let the change's revalidation and quote request land inside this act().
            await Promise.resolve();
        });

        await waitFor(() => expect(mockSaveSelectedQuote).toHaveBeenCalledWith(undefined));
    });

    it('does not dispatch a quotes request while the receive identity is incoherent (#28143/#30213)', async () => {
        const { result } = renderExchangeQuotes(VALID_DEFAULTS, {
            receiveAddress: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
            receiveAccountKey: mockAccountKey({ descriptor: 'receiveaccount1', symbol: ethSymbol }),
            receiveAccountSymbol: ethSymbol,
        });

        await act(async () => {
            await result.current.methods.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
        mockHandleRequest.mockClear();
        mockSaveSelectedQuote.mockClear();

        act(() => {
            result.current.methods.setValue('receiveCryptoSelect', {
                ...RECEIVE_CRYPTO_SELECT,
                id: 'binancecoin' as CryptoId,
            });
        });

        await waitFor(() => expect(mockSaveSelectedQuote).toHaveBeenCalledWith(undefined));
        await wait(700);

        expect(mockHandleRequest).not.toHaveBeenCalled();
    });

    it('aborts the in-flight request and clears the loading state when the receive identity becomes incoherent', async () => {
        mockHandleRequest.mockImplementationOnce((payload: unknown) => {
            const thunk = () => ({
                abort: mockAbort,
                unwrap: () => new Promise<ExchangeTrade[]>(() => {}),
            });

            return Object.assign(thunk, { payload });
        });

        const { result } = renderExchangeQuotes(VALID_DEFAULTS, {
            receiveAddress: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
            receiveAccountKey: mockAccountKey({ descriptor: 'receiveaccount1', symbol: ethSymbol }),
            receiveAccountSymbol: ethSymbol,
        });

        await act(async () => {
            await result.current.methods.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
        await waitFor(() => expect(result.current.quotes.isScheduledQuotesRefresh).toBe(true));
        expect(mockAbort).not.toHaveBeenCalled();

        act(() => {
            result.current.methods.setValue('receiveCryptoSelect', {
                ...RECEIVE_CRYPTO_SELECT,
                id: 'binancecoin' as CryptoId,
            });
        });

        await waitFor(() => expect(mockAbort).toHaveBeenCalled());
        await waitFor(() => expect(result.current.quotes.isScheduledQuotesRefresh).toBe(false));
    });

    it('clears the selected quote and refetches when only the receive account changes', async () => {
        const { result, rerender } = renderExchangeQuotes(VALID_DEFAULTS, {
            receiveAddress: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
            receiveAccountKey: mockAccountKey({ descriptor: 'receiveaccount1', symbol: ethSymbol }),
            receiveAccountSymbol: ethSymbol,
        });

        await act(async () => {
            await result.current.methods.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
        mockHandleRequest.mockClear();
        mockSaveSelectedQuote.mockClear();

        rerender({
            currentNetwork: getNetwork(btcSymbol),
            currentReceiveAccountKey: mockAccountKey({
                descriptor: 'receiveaccount2',
                symbol: ethSymbol,
            }),
        });

        await waitFor(() => expect(mockSaveSelectedQuote).toHaveBeenCalledWith(undefined));
        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
    });

    it('fetches quotes once the network becomes available again', async () => {
        const { result, rerender } = renderExchangeQuotes(VALID_DEFAULTS, {
            network: undefined,
            receiveAddress: '0xreceive',
        });

        await act(async () => {
            await result.current.methods.trigger();
        });

        await wait(700);

        expect(mockHandleRequest).not.toHaveBeenCalled();

        rerender({
            currentNetwork: getNetwork(btcSymbol),
            currentReceiveAccountKey: undefined,
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });
    });

    it('switches a DEX selection with a provider to CEX when only CEX quotes are available', async () => {
        const { result } = renderExchangeQuotes(
            {
                ...VALID_DEFAULTS,
                provider: DEX_QUOTE.exchange,
                exchangeType: TRADING_EXCHANGE_FORM_DEX,
            },
            { quotes: [CEX_QUOTE] },
        );

        expect(result.current.methods.getValues('exchangeType')).toBe(TRADING_EXCHANGE_FORM_CEX);

        await settlePendingUpdates();
    });

    it('preselects DEX when the first quote is DEX for a non-EVM send asset', async () => {
        const { result } = renderExchangeQuotes(VALID_DEFAULTS, {
            quotes: [DEX_QUOTE, CEX_QUOTE],
        });

        expect(result.current.methods.getValues('exchangeType')).toBe(TRADING_EXCHANGE_FORM_DEX);

        await settlePendingUpdates();
    });

    it('preselects CEX when the first quote is CEX for a non-EVM send asset', async () => {
        const { result } = renderExchangeQuotes(
            { ...VALID_DEFAULTS, exchangeType: TRADING_EXCHANGE_FORM_DEX },
            { quotes: [CEX_QUOTE, DEX_QUOTE] },
        );

        expect(result.current.methods.getValues('exchangeType')).toBe(TRADING_EXCHANGE_FORM_CEX);

        await settlePendingUpdates();
    });

    it('preselects DEX when the first quote is DEX for a native EVM send asset', async () => {
        const { result } = renderExchangeQuotes(
            { ...VALID_DEFAULTS, sendCryptoSelect: ETH_SEND_CRYPTO_SELECT },
            { network: getNetwork(ethSymbol), quotes: [DEX_QUOTE, CEX_QUOTE] },
        );

        expect(result.current.methods.getValues('exchangeType')).toBe(TRADING_EXCHANGE_FORM_DEX);

        await settlePendingUpdates();
    });

    it('preselects DEX when the first quote is DEX for an ERC-20 send asset', async () => {
        const { result } = renderExchangeQuotes(
            { ...VALID_DEFAULTS, sendCryptoSelect: USDT_SEND_CRYPTO_SELECT },
            { network: getNetwork(ethSymbol), quotes: [DEX_QUOTE, CEX_QUOTE] },
        );

        expect(result.current.methods.getValues('exchangeType')).toBe(TRADING_EXCHANGE_FORM_DEX);

        await settlePendingUpdates();
    });

    it('keeps the exchange type of an explicitly selected provider when the first quote is of the other type', async () => {
        const { result } = renderExchangeQuotes(
            { ...VALID_DEFAULTS, provider: CEX_QUOTE.exchange },
            { quotes: [DEX_QUOTE, CEX_QUOTE] },
        );

        expect(result.current.methods.getValues('exchangeType')).toBe(TRADING_EXCHANGE_FORM_CEX);

        await settlePendingUpdates();
    });

    it('passes the DEX-only preset to the quotes request', async () => {
        const { result } = renderExchangeQuotes(VALID_DEFAULTS, {
            receiveAddress: '0xreceive',
            isDexOnly: true,
        });

        await act(async () => {
            await result.current.methods.trigger();
        });

        await waitFor(() => expect(mockHandleRequest).toHaveBeenCalledTimes(1), { timeout: 1500 });

        expect(mockHandleRequest).toHaveBeenCalledWith(
            expect.objectContaining({ isDexOnly: true }),
        );
    });

    it('keeps DEX without falling back to CEX when DEX-only finds no quotes', async () => {
        const { result } = renderExchangeQuotes(
            { ...VALID_DEFAULTS, exchangeType: TRADING_EXCHANGE_FORM_DEX },
            { isDexOnly: true },
        );

        expect(result.current.methods.getValues('exchangeType')).toBe(TRADING_EXCHANGE_FORM_DEX);

        await settlePendingUpdates();
    });
});
