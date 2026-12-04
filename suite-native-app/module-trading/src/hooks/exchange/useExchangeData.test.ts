import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type LoadTradingCatalogsThunkDeps,
    TRADING_STORE_CATALOGS,
    tradingThunks,
} from '@suite-common/trading';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';
import {
    type AccountsRootState,
    type AccountsState,
    type WalletSettingsRootState,
    initialWalletSettingsState,
} from '@suite-common/wallet-core';
import { type LocaleSliceRootState, localeReducer } from '@suite-native/intl';
import {
    type PreloadedStatePartial,
    act,
    createStaticReducer,
    renderHookWithStoreProvider,
} from '@suite-native/test-utils-store';
import { type TradingRootState, tradingSlice } from '@suite-native/trading-state';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { useExchangeData } from './useExchangeData';

// The hook also selects wallet settings and locale while dispatching the trading load thunk.
type State = TradingRootState & AccountsRootState & WalletSettingsRootState & LocaleSliceRootState;

describe('useExchangeData', () => {
    const reducer = {
        locale: localeReducer,
        wallet: combineReducers({
            settings: createStaticReducer(initialWalletSettingsState),
            accounts: createStaticReducer<AccountsState>([]),
            trading: tradingSlice.prepareReducer({
                actionTypes: { storageLoad: mockActionType('storageLoad') },
            }),
        }),
    } as const;

    // The hook reads the catalog status from the query client that the thunk loads the catalogs into.
    const initServices = (preloadedState?: PreloadedStatePartial<State>) =>
        createTestCompositionRoot<LoadTradingCatalogsThunkDeps, State>({
            reducer,
            preloadedState,
            services: () => ({
                queryClient: mockTradingQueryClient(),
            }),
        }).services;

    type TestServices = ReturnType<typeof initServices>;

    const renderUseExchangeData = async (services: TestServices = initServices()) => {
        const ret = await renderHookWithStoreProvider(useExchangeData, { services });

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
        const { result } = await renderUseExchangeData();

        expect(result.current.isLoading).toBe(true);
        expect(result.current.lastLoadedTimestamp).toBe(0);
    });

    it('should settle after API queries are resolved', async () => {
        const { result } = await renderUseExchangeData();

        expect(result.current.isLoading).toBe(false);
        expect(result.current.lastLoadedTimestamp).toBeGreaterThan(0);
    });

    describe('loading the catalogs', () => {
        let loadTradingCatalogsThunkSpy: jest.SpyInstance;

        beforeEach(() => {
            loadTradingCatalogsThunkSpy = jest
                .spyOn(tradingThunks, 'loadTradingCatalogsThunk')
                .mockImplementation((() => ({ type: 'TEST_ACTION' })) as () => any);
        });

        it('loads every store catalog once on mount', async () => {
            const { rerender } = await renderUseExchangeData();
            await rerender({});

            expect(loadTradingCatalogsThunkSpy).toHaveBeenCalledTimes(1);
            expect(loadTradingCatalogsThunkSpy).toHaveBeenCalledWith({
                catalogs: TRADING_STORE_CATALOGS,
                forceReload: false,
            });
        });

        it('forces a reload on refetch', async () => {
            const { result } = await renderUseExchangeData();
            await act(async () => {
                await result.current.refetch();
            });

            expect(loadTradingCatalogsThunkSpy).toHaveBeenCalledTimes(2);
            expect(loadTradingCatalogsThunkSpy).toHaveBeenLastCalledWith({
                catalogs: TRADING_STORE_CATALOGS,
                forceReload: true,
            });
        });
    });
});
