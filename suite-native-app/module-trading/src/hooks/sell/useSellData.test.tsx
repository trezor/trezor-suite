import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type LoadInitialDataThunkDeps,
    TRADING_CATALOGS,
    tradingSellActions,
    tradingThunks,
} from '@suite-common/trading';
import {
    mockGetSelectedAccount,
    mockGetTradingEnvironment,
    mockTradingQueryClient,
} from '@suite-common/trading/mocks';
import {
    type AccountsRootState,
    type WalletSettingsRootState,
    initialWalletSettingsState,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { type LocaleSliceRootState, localeReducer } from '@suite-native/intl';
import {
    type PreloadedStatePartial,
    act,
    createStaticReducer,
    renderHookWithStoreProvider,
} from '@suite-native/test-utils-store';
import { getBtcAccount, getInitializedTradingState } from '@suite-native/trading-fixtures';
import { type TradingRootState, tradingSlice } from '@suite-native/trading-state';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { useSellData } from './useSellData';

// The hook also selects wallet settings and locale while dispatching the trading load thunk.
type State = TradingRootState & AccountsRootState & WalletSettingsRootState & LocaleSliceRootState;

const btc1Account = getBtcAccount({ descriptor: asAccountDescriptor('btc1normal') });
const btc2Account = getBtcAccount({ descriptor: asAccountDescriptor('btcAccount2') });
const btc3Account = getBtcAccount({ descriptor: asAccountDescriptor('btcAccount3') });

describe('useSellData', () => {
    const accounts = [
        btc1Account,
        btc2Account,
        { ...btc3Account, descriptor: asAccountDescriptor('') },
    ];

    const reducer = {
        locale: localeReducer,
        wallet: combineReducers({
            settings: createStaticReducer(initialWalletSettingsState),
            accounts: createStaticReducer(accounts),
            trading: tradingSlice.prepareReducer({
                actionTypes: { storageLoad: mockActionType('storageLoad') },
            }),
        }),
    } as const;

    // The hook reads the catalog status from the query client that the thunk loads the catalogs into.
    const createSellDataServices = (preloadedState?: PreloadedStatePartial<State>) =>
        createTestCompositionRoot<LoadInitialDataThunkDeps, State>({
            reducer,
            preloadedState,
            services: () => ({
                getSelectedAccount: mockGetSelectedAccount(),
                getTradingEnvironment: mockGetTradingEnvironment(),
                queryClient: mockTradingQueryClient(),
            }),
        }).services;

    type TestServices = ReturnType<typeof createSellDataServices>;

    const getInitializedServices = (tradingAccountKey: AccountKey | undefined) => {
        const tradingState = getInitializedTradingState('sell');
        tradingState.sell!.tradingAccountKey = tradingAccountKey;

        return createSellDataServices({
            wallet: {
                trading: tradingState,
            },
        });
    };

    const renderUseSellData = async (services: TestServices = createSellDataServices()) => {
        const ret = await renderHookWithStoreProvider(useSellData, { services });

        await act(() => Promise.resolve()); // Wait for all effects to run

        return ret;
    };

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
        global.fetch = jest.fn().mockImplementation(() =>
            Promise.resolve({
                json: () => Promise.resolve({}),
                ok: true,
            }),
        );
    });

    it('should have isLoading with value true on 1st call', async () => {
        global.fetch = jest.fn().mockImplementation(
            () =>
                new Promise(resolve => {
                    setTimeout(() => {
                        resolve({
                            json: () => Promise.resolve({}),
                            ok: true,
                        });
                    }, 100);
                }),
        );
        const { result } = await renderUseSellData();

        expect(result.current.isLoading).toBe(true);
        expect(result.current.lastLoadedTimestamp).toBe(0);
    });

    it('should settle after API queries are resolved', async () => {
        const { result } = await renderUseSellData();

        expect(result.current.isLoading).toBe(false);
        expect(result.current.lastLoadedTimestamp).toBeGreaterThan(0);
    });

    it('should dispatch loadInitialDataThunk only once', async () => {
        const initialThunkLoadActionSpy = jest
            .spyOn(tradingThunks, 'loadInitialDataThunk')
            .mockImplementation((() => ({ type: 'TEST_ACTION' })) as () => any);

        const { rerender } = await renderUseSellData();
        await rerender({});

        expect(initialThunkLoadActionSpy).toHaveBeenCalledTimes(1);
    });

    it('should force reload on refetch and respect the cache on subsequent account changes', async () => {
        const initialThunkLoadActionSpy = jest
            .spyOn(tradingThunks, 'loadInitialDataThunk')
            .mockImplementation((() => ({ type: 'TEST_ACTION' })) as () => any);

        const services = createSellDataServices();
        const { result } = await renderUseSellData(services);
        await act(async () => {
            await result.current.refetch();
        });

        expect(initialThunkLoadActionSpy).toHaveBeenCalledTimes(2);
        expect(initialThunkLoadActionSpy).toHaveBeenNthCalledWith(1, {
            activeSection: 'sell',
            catalogs: TRADING_CATALOGS,
            forceReload: false,
        });
        expect(initialThunkLoadActionSpy).toHaveBeenLastCalledWith({
            activeSection: 'sell',
            catalogs: TRADING_CATALOGS,
            forceReload: true,
        });

        await act(() => {
            services.store.dispatch(tradingSellActions.setTradingAccountKey(btc2Account.key));
        });
        expect(initialThunkLoadActionSpy).toHaveBeenLastCalledWith({
            activeSection: 'sell',
            catalogs: TRADING_CATALOGS,
            forceReload: false,
        });
    });

    describe('on send account descriptor change', () => {
        let initialThunkLoadActionSpy: jest.SpyInstance;

        beforeEach(() => {
            initialThunkLoadActionSpy = jest
                .spyOn(tradingThunks, 'loadInitialDataThunk')
                .mockImplementation((() => ({ type: 'TEST_ACTION' })) as () => any);
        });

        it('should dispatch loadInitialDataThunk when account is changed with descriptor', async () => {
            const services = getInitializedServices(undefined);
            await renderUseSellData(services);

            // Clear the initial call
            initialThunkLoadActionSpy.mockClear();

            await act(() => {
                services.store.dispatch(tradingSellActions.setTradingAccountKey(btc2Account.key));
            });

            // Wait for the effect to run
            await act(async () => {
                await new Promise(resolve => setTimeout(resolve, 0));
            });

            expect(initialThunkLoadActionSpy).toHaveBeenCalledWith({
                activeSection: 'sell',
                catalogs: TRADING_CATALOGS,
                forceReload: false,
            });
        });

        it('should not dispatch loadInitialDataThunk when descriptor is not changed', async () => {
            const services = getInitializedServices(btc2Account.key);
            await renderUseSellData(services);

            // Clear the initial call
            initialThunkLoadActionSpy.mockClear();

            await act(() => {
                services.store.dispatch(tradingSellActions.setTradingAccountKey(btc2Account.key));
            });

            // Wait for effects to run
            await act(async () => {
                await new Promise(resolve => setTimeout(resolve, 0));
            });

            expect(initialThunkLoadActionSpy).toHaveBeenCalledTimes(0);
        });

        it('should dispatch loadInitialDataThunk without a forced API key when descriptor is empty string', async () => {
            const services = getInitializedServices(btc1Account.key);
            await renderUseSellData(services);

            // Clear the initial call
            initialThunkLoadActionSpy.mockClear();

            await act(() => {
                services.store.dispatch(tradingSellActions.setTradingAccountKey(btc3Account.key));
            });

            // Wait for the effect to run
            await act(async () => {
                await new Promise(resolve => setTimeout(resolve, 0));
            });

            expect(initialThunkLoadActionSpy).toHaveBeenCalledTimes(1);
            expect(initialThunkLoadActionSpy).toHaveBeenCalledWith({
                activeSection: 'sell',
                catalogs: TRADING_CATALOGS,
                forceReload: false,
            });
        });

        it('should dispatch loadInitialDataThunk without a forced API key when descriptor is undefined', async () => {
            const services = getInitializedServices(btc1Account.key);
            await renderUseSellData(services);

            // Clear the initial call
            initialThunkLoadActionSpy.mockClear();

            await act(() => {
                services.store.dispatch(tradingSellActions.setTradingAccountKey(undefined));
            });

            // Wait for the effect to run
            await act(async () => {
                await new Promise(resolve => setTimeout(resolve, 0));
            });

            expect(initialThunkLoadActionSpy).toHaveBeenCalledTimes(1);
            expect(initialThunkLoadActionSpy).toHaveBeenLastCalledWith({
                activeSection: 'sell',
                catalogs: TRADING_CATALOGS,
                forceReload: false,
            });
        });
    });
});
