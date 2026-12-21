import { type PropsWithChildren } from 'react';

import { combineReducers } from '@reduxjs/toolkit';

import { type QueryClientDep, QueryClientProvider } from '@suite-common/react-query';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-common/test-utils';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices, createWeakMapSelector } from '@trezor/redux-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import {
    type BuyFormSelectorState,
    selectBuyForm,
    selectSelectedBuyQuote,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import { useBuyFormQuotes, useBuyQuotesData } from './useBuyFormQuotes';
import { mockTradingQueryClient } from '../../../mocks';
import {
    mockBuyCatalog,
    mockBuyInfoCatalog,
    mockRawBuyQuote as mockQuote,
    mockBuyRequest as request,
} from '../../../mocks/mockBuyQuote';
import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import { type TradingState } from '../../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../../reducers/tradingReducer';
import {
    selectTradeApiInstallSalt,
    selectTradingBuyQuotesRequest,
} from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { createInstallTradeApiKey, createSaltedTradeApiKey } from '../../utils/tradeApiSaltUtils';
import { tradingFormsReducer } from '../tradingFormsReducer';

const buyCatalog = mockBuyCatalog('provider1', 'provider2');
const createQuotes = () => [mockQuote(), mockQuote({ exchange: 'provider2', rate: 2 })];

const receiveAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

const selectParams = createWeakMapSelector.withTypes<BuyFormSelectorState>()(
    [
        state => selectBuyForm(state).amount,
        state => selectBuyForm(state).isOpen,
        state => selectBuyForm(state).receive,
    ],
    (amount, isOpen, receive) => {
        if (!amount || !isOpen) {
            return undefined;
        }

        return {
            request: { ...request, fiatStringAmount: amount, receiveAddress: receive?.address },
            receiveAccountKey: receive?.type === 'account' ? receive.accountKey : undefined,
        };
    },
);

type TestState = {
    tradingForms: ReturnType<typeof tradingFormsReducer>;
    wallet: { trading: TradingState; accounts: Account[] };
};

const renderWithBuyForm = <Result,>(callback: () => Result) => {
    const queryClient = mockTradingQueryClient({ buyCatalog, infoCatalog: mockBuyInfoCatalog });
    const { services } = createTestCompositionRoot<WithServices<QueryClientDep>, TestState>({
        reducer: combineReducers({
            tradingForms: tradingFormsReducer,
            wallet: combineReducers({
                trading: prepareTradingReducer({
                    actionTypes: { storageLoad: mockActionType('storageLoad') },
                }),
                accounts: (accounts: Account[] = [receiveAccount]) => accounts,
            }),
        }),
        services: () => ({ queryClient }),
    });
    services.store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    const wrapper = ({ children }: PropsWithChildren) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const render = <MountedResult,>(mountedCallback: () => MountedResult) =>
        renderHookWithStoreProvider(mountedCallback, { services, wrapper });

    return {
        ...render(callback),
        // Another component of the same form, mounted when the test calls it.
        mount: render,
        open: (receiveAccountKey?: AccountKey) =>
            act(() => {
                if (receiveAccountKey) {
                    services.store.dispatch(
                        buyFormActions.receiveAccountChanged({ accountKey: receiveAccountKey }),
                    );
                }
                services.store.dispatch(buyFormActions.opened());
            }),
        dispatch: services.store.dispatch,
        getState: services.store.getState,
    };
};

describe('useBuyFormQuotes', () => {
    let fetchBuyQuotes: jest.SpyInstance;

    beforeEach(() => {
        fetchBuyQuotes = jest
            .spyOn(tradeApi, 'fetchBuyQuotes')
            .mockImplementation(() => Promise.resolve(createQuotes()));
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('debounces amount edits but requests a new address immediately', async () => {
        jest.useFakeTimers();
        const { dispatch, result } = renderWithBuyForm(() => {
            useBuyFormQuotes(selectParams);

            return useBuyQuotesData(selectParams).isLoading;
        });
        const typeAmount = (amount: string) =>
            act(() => {
                dispatch(buyFormActions.amountChanged({ amount, amountInput: 'fiat' }));
            });
        typeAmount('');
        act(() => {
            dispatch(buyFormActions.opened());
        });
        typeAmount('1');
        expect(result.current).toBe(true);
        await act(() => jest.advanceTimersByTimeAsync(200));
        typeAmount('100');
        await act(() => jest.advanceTimersByTimeAsync(299));
        expect(fetchBuyQuotes).not.toHaveBeenCalled();
        await act(() => jest.advanceTimersByTimeAsync(1));
        expect(fetchBuyQuotes).toHaveBeenCalledTimes(1);
        expect(fetchBuyQuotes).toHaveBeenCalledWith(request, expect.any(AbortSignal));
        typeAmount('200');
        act(() => {
            dispatch(buyFormActions.externalReceiveAddressChanged({ address: 'new-address' }));
        });
        await act(() => jest.advanceTimersByTimeAsync(0));
        expect(fetchBuyQuotes).toHaveBeenLastCalledWith(
            { ...request, fiatStringAmount: '200', receiveAddress: 'new-address' },
            expect.any(AbortSignal),
        );
        await act(() => jest.advanceTimersByTimeAsync(300));
        expect(fetchBuyQuotes).toHaveBeenCalledTimes(2);
    });

    it('fetches the prefilled request for the readers and follows the chosen provider', async () => {
        const { open, getState, result, dispatch } = renderWithBuyForm(() => {
            useBuyFormQuotes(selectParams);

            return useBuyQuotesData(selectParams).data;
        });
        await open();
        await waitFor(() =>
            expect(selectSelectedBuyQuote(getState())?.provider.id).toBe('provider1'),
        );
        expect(selectTradingBuyQuotesRequest(getState())).toEqual(request);

        const chosen = result.current?.quotes[1];
        if (!chosen) {
            throw new Error('Expected a second offer');
        }
        act(() => {
            dispatch(buyFormActions.providerChanged(chosen));
        });
        expect(selectSelectedBuyQuote(getState())).toBe(chosen);
    });

    it('fetches nothing while the form is closed', async () => {
        const { result } = renderWithBuyForm(() => {
            useBuyFormQuotes(selectParams);

            return useBuyQuotesData(selectParams).isLoading;
        });

        await act(() => Promise.resolve());

        expect(result.current).toBe(false);
        expect(fetchBuyQuotes).not.toHaveBeenCalled();
    });

    it('leaves fetching to it, so readers alone fetch nothing', async () => {
        const { result, open } = renderWithBuyForm(() => useBuyQuotesData(selectParams).data);

        await open();

        expect(result.current).toBeUndefined();
        expect(fetchBuyQuotes).not.toHaveBeenCalled();
    });

    it('refreshes once per interval even when more readers mount', async () => {
        jest.useFakeTimers();
        const { mount, open } = renderWithBuyForm(() => {
            useBuyFormQuotes(selectParams);
            useBuyQuotesData(selectParams);
        });

        await open();
        await act(() => jest.advanceTimersByTimeAsync(10_000));
        // A reader that mounts later, as the provider picker in its modal does.
        mount(() => useBuyQuotesData(selectParams));
        await act(() =>
            jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000),
        );

        expect(fetchBuyQuotes).toHaveBeenCalledTimes(2);
    });

    it('stops refreshing when the form offers no quote', async () => {
        jest.useFakeTimers();
        fetchBuyQuotes.mockResolvedValue([]);
        const { open } = renderWithBuyForm(() => useBuyFormQuotes(selectParams));

        await open();
        await act(() =>
            jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000 * 2),
        );

        expect(fetchBuyQuotes).toHaveBeenCalledTimes(1);
    });

    it('salts the trade API key with the receive account of the request', async () => {
        const setApiKey = jest.spyOn(tradeApi, 'setApiKey');
        const { open, getState } = renderWithBuyForm(() => useBuyFormQuotes(selectParams));

        await open(receiveAccount.key);
        await waitFor(() => expect(fetchBuyQuotes).toHaveBeenCalled());

        expect(setApiKey).toHaveBeenCalledWith(
            createSaltedTradeApiKey({
                salt: selectTradeApiInstallSalt(getState()) ?? '',
                descriptor: receiveAccount.descriptor,
            }),
        );
    });

    it('uses the install trade API key without a receive account', async () => {
        const setApiKey = jest.spyOn(tradeApi, 'setApiKey');
        const { open, getState } = renderWithBuyForm(() => useBuyFormQuotes(selectParams));

        await open();
        await waitFor(() => expect(fetchBuyQuotes).toHaveBeenCalled());

        expect(setApiKey).toHaveBeenCalledWith(
            createInstallTradeApiKey(selectTradeApiInstallSalt(getState()) ?? ''),
        );
    });

    it('blocks submission through the debounce and placeholder windows and hides an empty amount', async () => {
        const { result, open, dispatch, getState } = renderWithBuyForm(() => {
            useBuyFormQuotes(selectParams);

            return useBuyQuotesData(selectParams).isLoading;
        });
        await open();
        await waitFor(() => expect(selectSelectedBuyQuote(getState())).toBeDefined());
        await waitFor(() => expect(result.current).toBe(false));
        act(() => {
            dispatch(buyFormActions.amountChanged({ amount: '200', amountInput: 'fiat' }));
        });
        expect(result.current).toBe(true);
        jest.mocked(tradeApi.fetchBuyQuotes).mockReturnValue(new Promise(() => {}));
        await waitFor(() => expect(tradeApi.fetchBuyQuotes).toHaveBeenCalledTimes(2));
        expect(result.current).toBe(true);
        expect(selectSelectedBuyQuote(getState())).toBeDefined();
        act(() => {
            dispatch(buyFormActions.amountChanged({ amount: '', amountInput: 'fiat' }));
        });
        expect(selectSelectedBuyQuote(getState())).toBeUndefined();
        expect(result.current).toBe(false);
    });
});
