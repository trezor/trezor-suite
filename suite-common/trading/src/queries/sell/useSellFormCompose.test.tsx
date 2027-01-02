import { type PropsWithChildren } from 'react';

import { type UnknownAction, createAction } from '@reduxjs/toolkit';
import { type CryptoId, type SellFiatTrade } from 'invity-api';

import { type QueryClientDep, QueryClientProvider } from '@suite-common/react-query';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-common/test-utils';
import {
    composeSendFormTransactionFeeLevelsThunk,
    deriveTronColdRecipient,
    feesActions,
    feesReducer,
    fiatRatesInitialState,
    initialWalletSettingsState,
} from '@suite-common/wallet-core';
import { type Account, type FeesState, type FormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import {
    type PrecomposedTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { createDeferred } from '@trezor/utils';

import { getSellQuotesQueryKey } from './sellQuotesQueryOptions';
import { useSellFormCompose } from './useSellFormCompose';
import {
    mockBuyInfoCatalog,
    mockRawSellQuote,
    mockSellCatalog,
    mockSellRequest,
    mockTradingQueryClient,
} from '../../../mocks';
import { sellFormActions } from '../../forms/sell/sellFormSlice';
import { tradingFormsReducer } from '../../forms/tradingFormsReducer';
import {
    type TradingState,
    tradingCommonReducer,
    initialState as tradingInitialState,
} from '../../reducers/tradingCommonReducer';
import {
    selectTradingFormAccount,
    selectTradingFormCryptoId,
} from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { getComposeAddressPlaceholder } from '../../utils/composeAddressPlaceholderUtils';

jest.mock('@suite-common/wallet-core', () => {
    const actualModule = jest.requireActual('@suite-common/wallet-core');
    const actualCompose = actualModule.composeSendFormTransactionFeeLevelsThunk;

    return {
        ...actualModule,
        deriveTronColdRecipient: jest.fn(),
        composeSendFormTransactionFeeLevelsThunk: Object.assign(jest.fn(), {
            typePrefix: actualCompose.typePrefix,
            pending: actualCompose.pending,
            fulfilled: actualCompose.fulfilled,
            rejected: actualCompose.rejected,
        }),
    };
});

jest.mock('../../utils/composeAddressPlaceholderUtils', () => ({
    getComposeAddressPlaceholder: jest.fn(),
}));

jest.mock('../../selectors/tradingSelectors', () => ({
    ...jest.requireActual('../../selectors/tradingSelectors'),
    selectTradingFormAccount: jest.fn(),
    selectTradingFormCryptoId: jest.fn(),
}));

const PLACEHOLDER = 'placeholder-address';

const btcAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    balance: '100000000',
    availableBalance: '100000000',
});

const otherBtcAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('otherDescriptor'),
    balance: '100000000',
    availableBalance: '100000000',
});

const USDC_CONTRACT = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';

const usdcAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    tokens: [
        { standard: 'ERC20', contract: USDC_CONTRACT, symbol: 'usdc', decimals: 6, balance: '50' },
    ],
});

const bitcoinCryptoId = 'bitcoin' as CryptoId;
const usdcCryptoId = `ethereum--${USDC_CONTRACT}` as CryptoId;

const getCryptoId = (account: Account | undefined) =>
    account?.symbol === 'eth' ? usdcCryptoId : bitcoinCryptoId;

const accountUpdated = createAction<Account>('test/accountUpdated');

const deviceConnectionChanged = createAction<boolean>('test/deviceConnectionChanged');

const feesUpdated = (blockHeight: number, feePerUnit: string) =>
    feesActions.updateMultipleFees({
        [asNetworkSymbol('btc')]: {
            status: 'loaded',
            data: {
                blockHeight,
                blockTime: 10,
                minFee: 1,
                maxFee: 100,
                minPriorityFee: 0,
                levels: [{ label: 'normal', feePerUnit, blocks: 1 }],
            },
        },
    });

const FINAL_LEVEL: PrecomposedTransaction = {
    type: 'final',
    fee: '2000',
    feePerByte: '2',
    totalSpent: '1000',
    bytes: 0,
    max: '0.5',
    inputs: [],
    outputs: [],
    outputsPermutation: [],
};

const ERROR_LEVEL: PrecomposedTransaction = {
    type: 'error',
    error: 'NOT-ENOUGH-FUNDS',
    errorMessage: { id: 'AMOUNT_IS_NOT_ENOUGH' },
};

const composeMock = jest.mocked(composeSendFormTransactionFeeLevelsThunk);

const mockComposedLevel = (level: PrecomposedTransaction | Promise<PrecomposedTransaction>) =>
    composeMock.mockImplementation(
        createThunk(
            composeSendFormTransactionFeeLevelsThunk.typePrefix,
            async (_, { fulfillWithValue }) => fulfillWithValue({ normal: await level }),
        ),
    );

const getComposedFormState = (call = 0): FormState | undefined =>
    composeMock.mock.calls[call]?.[0].formState;

const walletState = {
    trading: tradingInitialState,
    settings: initialWalletSettingsState,
    fiat: {
        ...fiatRatesInitialState,
        current: {
            [getFiatRateKey(asNetworkSymbol('btc'), 'usd')]: {
                rate: 100_000,
                usdRate: 100_000,
                isLoading: false,
                error: null,
            },
        },
    },
};

type TestWalletState = Omit<typeof walletState, 'trading'> & {
    trading: TradingState;
    fees: FeesState;
    accounts: Account[];
};

type TestState = {
    tradingForms: ReturnType<typeof tradingFormsReducer>;
    device: { devices: never[]; selectedDevice: TrezorDevice | undefined };
    wallet: TestWalletState;
};

const flush = () => act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));

const renderCompose = (initialAccount: Account = btcAccount) => {
    const queryClient = mockTradingQueryClient({
        infoCatalog: mockBuyInfoCatalog,
        sellCatalog: mockSellCatalog('provider1', 'provider2'),
    });
    const { services } = createTestCompositionRoot<WithServices<QueryClientDep>, TestState>({
        reducer: (state, action: UnknownAction): TestState => {
            const wallet = state?.wallet ?? {
                ...walletState,
                fees: { [initialAccount.symbol]: { status: 'loading' } },
                accounts: [initialAccount],
            };

            return {
                tradingForms: tradingFormsReducer(state?.tradingForms, action),
                device: {
                    devices: [],
                    selectedDevice: deviceConnectionChanged.match(action)
                        ? mockSuiteDevice({ connected: action.payload })
                        : state?.device.selectedDevice,
                },
                wallet: {
                    ...wallet,
                    trading: tradingCommonReducer(wallet.trading, action),
                    accounts: accountUpdated.match(action) ? [action.payload] : wallet.accounts,
                    fees: feesReducer(wallet.fees, action),
                },
            };
        },
        services: () => ({ queryClient }),
    });
    const wrapper = ({ children }: PropsWithChildren) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const dispatch = (...actions: UnknownAction[]) =>
        act(() => {
            actions.forEach(action => services.store.dispatch(action));
        });

    return {
        ...renderHookWithStoreProvider(() => useSellFormCompose(), { services, wrapper }),
        dispatch,
        getFormAmount: () => services.store.getState().tradingForms.sell.amount,
        applyMax: () =>
            dispatch(
                sellFormActions.opened(),
                sellFormActions.fractionApplied({ amount: '', fractionButton: 'max' }),
            ),
        refetchQuotes: () =>
            act(() =>
                queryClient.refetchQueries({
                    queryKey: getSellQuotesQueryKey(
                        services.store.getState().tradingForms.sell.debouncedQuotesRequest,
                    ),
                }),
            ),
        requestCrypto: (cryptoStringAmount: string, account: Account = btcAccount) =>
            dispatch(
                sellFormActions.amountChanged({
                    amount: cryptoStringAmount,
                    amountInput: 'crypto',
                }),
                sellFormActions.quotesRequestDebounced({
                    request: {
                        ...mockSellRequest,
                        cryptoStringAmount,
                        cryptoCurrency: getCryptoId(account),
                    },
                    accountKey: account.key,
                }),
            ),
        requestFiat: (fiatStringAmount: string) =>
            dispatch(
                sellFormActions.amountChanged({ amount: fiatStringAmount, amountInput: 'fiat' }),
                sellFormActions.quotesRequestDebounced({
                    request: { ...mockSellRequest, amountInCrypto: false, fiatStringAmount },
                    accountKey: btcAccount.key,
                }),
            ),
    };
};

let fetchSellQuotes: jest.SpyInstance<Promise<SellFiatTrade[]>>;

beforeEach(() => {
    jest.mocked(selectTradingFormAccount).mockImplementation(state => state.wallet.accounts[0]);
    jest.mocked(selectTradingFormCryptoId).mockImplementation(state =>
        getCryptoId(state.wallet.accounts[0]),
    );
    jest.mocked(getComposeAddressPlaceholder).mockResolvedValue(PLACEHOLDER);
    jest.mocked(deriveTronColdRecipient).mockResolvedValue(undefined);
    fetchSellQuotes = jest
        .spyOn(tradeApi, 'fetchSellQuotes')
        .mockResolvedValue([mockRawSellQuote()]);
    mockComposedLevel(FINAL_LEVEL);
});

afterEach(() => {
    jest.resetAllMocks();
    jest.restoreAllMocks();
});

describe('fee estimate', () => {
    it('derives the placeholder for the form account and again after an account change', async () => {
        const form = renderCompose();
        await waitFor(() => expect(getComposeAddressPlaceholder).toHaveBeenCalledTimes(1));

        await form.dispatch(accountUpdated(otherBtcAccount));

        await waitFor(() => expect(getComposeAddressPlaceholder).toHaveBeenCalledTimes(2));
        expect(jest.mocked(getComposeAddressPlaceholder).mock.calls[1]?.[0]).toBe(otherBtcAccount);
    });

    it('derives the recipient again once the device connects', async () => {
        const form = renderCompose();
        await waitFor(() => expect(deriveTronColdRecipient).toHaveBeenCalledTimes(1));

        await form.dispatch(deviceConnectionChanged(true));

        await waitFor(() => expect(deriveTronColdRecipient).toHaveBeenCalledTimes(2));
    });
});

describe('compose', () => {
    it('composes a crypto amount only after its quotes are loaded', async () => {
        const form = renderCompose();
        await form.requestCrypto('0.01');
        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(1));

        const quotes = createDeferred<SellFiatTrade[]>();
        fetchSellQuotes.mockReturnValue(quotes.promise);
        await form.requestCrypto('0.02');
        await flush();
        expect(composeMock).toHaveBeenCalledTimes(1);
        expect(form.result.current.composed).toBeUndefined();

        await act(() => {
            quotes.resolve([mockRawSellQuote()]);
        });

        await waitFor(() =>
            expect(form.result.current).toMatchObject({
                isComposing: false,
                composed: { selectedFee: 'normal' },
                error: undefined,
            }),
        );
        expect(getComposedFormState(1)?.outputs[0]).toMatchObject({
            address: PLACEHOLDER,
            amount: '0.02',
            token: null,
        });
    });

    it('does not compose the previous amount while a new one is debounced', async () => {
        fetchSellQuotes.mockResolvedValue([
            mockRawSellQuote({ error: 'Amount too low', minCrypto: 0.002 }),
        ]);
        const form = renderCompose();
        await form.requestCrypto('0.001');
        await waitFor(() => expect(fetchSellQuotes).toHaveBeenCalled());
        await flush();

        await form.dispatch(
            sellFormActions.amountChanged({ amount: '0.01', amountInput: 'crypto' }),
            sellFormActions.quotesDebounceStarted(),
        );
        await flush();

        expect(composeMock).not.toHaveBeenCalled();
    });

    it('does not compose with the request of another asset', async () => {
        const form = renderCompose(usdcAccount);
        await form.requestCrypto('10', usdcAccount);
        await waitFor(() => expect(form.result.current.composed).toBeDefined());

        jest.mocked(selectTradingFormCryptoId).mockReturnValue('ethereum' as CryptoId);
        await form.dispatch(
            accountUpdated({ ...usdcAccount, availableBalance: '100000000000000000000' }),
        );
        await flush();

        expect(composeMock).toHaveBeenCalledTimes(1);
        expect(form.result.current.composed).toBeUndefined();
    });

    it('composes a fiat amount from the selected quote and again after a provider change, not on a quotes refresh with the same data', async () => {
        fetchSellQuotes.mockResolvedValue([
            mockRawSellQuote({ cryptoStringAmount: '0.001', rate: 2 }),
            mockRawSellQuote({ exchange: 'provider2', cryptoStringAmount: '0.002', rate: 1 }),
        ]);
        const form = renderCompose();

        await form.requestFiat('100');
        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(1));
        await form.dispatch(sellFormActions.providerChanged({ provider: 'provider2' }));
        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(2));
        await form.refetchQuotes();
        await flush();

        expect(fetchSellQuotes).toHaveBeenCalledTimes(2);
        expect(composeMock).toHaveBeenCalledTimes(2);
        expect(getComposedFormState(0)?.outputs[0]?.amount).toBe('0.001');
        expect(getComposedFormState(1)?.outputs[0]?.amount).toBe('0.002');
    });

    it('does not compose a fiat amount whose quote is above the balance', async () => {
        fetchSellQuotes.mockResolvedValue([mockRawSellQuote({ cryptoStringAmount: '2' })]);
        const form = renderCompose();

        await form.requestFiat('100');
        await waitFor(() => expect(fetchSellQuotes).toHaveBeenCalled());
        await flush();

        expect(composeMock).not.toHaveBeenCalled();
    });

    it('composes a crypto amount again on a quotes refresh, a balance, fee or block change', async () => {
        const form = renderCompose();
        await form.requestCrypto('0.01');
        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(1));

        await form.refetchQuotes();
        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(2));
        await form.dispatch(accountUpdated({ ...btcAccount, availableBalance: '90000000' }));
        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(3));
        await form.dispatch(feesUpdated(1, '5'));
        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(4));
        await form.dispatch(feesUpdated(1, '6'));
        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(5));
        await form.dispatch(feesUpdated(2, '6'));

        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(6));
    });

    it('keeps the error over a new compose for the same quotes request, not for a new one', async () => {
        mockComposedLevel(ERROR_LEVEL);
        const form = renderCompose();
        await form.requestCrypto('0.01');
        await waitFor(() => expect(form.result.current.error?.type).toBe('compose'));
        mockComposedLevel(new Promise(() => {}));

        await form.refetchQuotes();

        await waitFor(() => expect(form.result.current.isComposing).toBe(true));
        expect(form.result.current.error?.type).toBe('compose');

        await form.requestCrypto('0.02');

        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(3));
        expect(form.result.current.error).toBeUndefined();
    });

    it('does not offer the transaction of the previous compose while a new one runs', async () => {
        const form = renderCompose();
        await form.requestCrypto('0.01');
        await waitFor(() => expect(form.result.current.composed).toBeDefined());
        mockComposedLevel(new Promise(() => {}));

        await form.refetchQuotes();

        await waitFor(() => expect(form.result.current.isComposing).toBe(true));
        expect(form.result.current.composed).toBeUndefined();
    });
});

describe('Max', () => {
    it('composes without quotes, writes the max into the form and does not compose again when its quotes arrive', async () => {
        const form = renderCompose();

        await form.applyMax();

        await waitFor(() => expect(form.getFormAmount()).toBe('0.5'));
        expect(fetchSellQuotes).not.toHaveBeenCalled();
        expect(getComposedFormState()).toMatchObject({ setMaxOutputId: 0 });

        await form.dispatch(
            sellFormActions.quotesRequestDebounced({
                request: { ...mockSellRequest, cryptoStringAmount: '0.5' },
                accountKey: btcAccount.key,
            }),
        );
        await waitFor(() => expect(fetchSellQuotes).toHaveBeenCalled());
        await flush();

        expect(composeMock).toHaveBeenCalledTimes(1);
        expect(form.result.current.composed).toBeDefined();
    });

    it('composes again after a balance change and writes the new max', async () => {
        const form = renderCompose();
        await form.applyMax();
        await waitFor(() => expect(form.getFormAmount()).toBe('0.5'));
        mockComposedLevel({ ...FINAL_LEVEL, max: '0.4' });

        await form.dispatch(accountUpdated({ ...btcAccount, availableBalance: '90000000' }));

        await waitFor(() => expect(form.getFormAmount()).toBe('0.4'));
        expect(composeMock).toHaveBeenCalledTimes(2);
    });

    it('does not write the max of a compose that finishes after Max ended', async () => {
        const level = createDeferred<PrecomposedTransaction>();
        mockComposedLevel(level.promise);
        const form = renderCompose();
        await form.applyMax();
        await waitFor(() => expect(composeMock).toHaveBeenCalledTimes(1));

        await form.dispatch(
            sellFormActions.amountChanged({ amount: '0.01', amountInput: 'crypto' }),
        );
        await act(() => {
            level.resolve(FINAL_LEVEL);
        });
        await flush();

        expect(form.getFormAmount()).toBe('0.01');
    });
});
