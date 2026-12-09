import { combineReducers } from '@reduxjs/toolkit';

import { type QueryClientDep } from '@suite-common/react-query';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';
import {
    type AccountsRootState,
    type AccountsState,
    type WalletSettingsRootState,
    initialWalletSettingsState,
} from '@suite-common/wallet-core';
import { type LocaleSliceRootState, localeReducer } from '@suite-native/intl';
import {
    act,
    createStaticReducer,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-native/test-utils-store';
import { sellInvity } from '@suite-native/trading-fixtures';
import { type TradingRootState, tradingSlice } from '@suite-native/trading-state';
import { type WithServices } from '@trezor/redux-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';
import { createDeferred } from '@trezor/utils';

import { useSellData } from './useSellData';

// The store the hook renders in, which also holds wallet settings and locale.
type State = TradingRootState & AccountsRootState & WalletSettingsRootState & LocaleSliceRootState;

describe('useSellData', () => {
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

    // The hook reads the coin info and the sell catalog from the query client.
    const initServices = () =>
        createTestCompositionRoot<WithServices<QueryClientDep>, State>({
            reducer,
            services: () => ({ queryClient: mockTradingQueryClient() }),
        }).services;

    type TestServices = ReturnType<typeof initServices>;

    const renderUseSellData = async (services: TestServices) => {
        const ret = await renderHookWithStoreProvider(useSellData, { services });

        await act(() => Promise.resolve()); // Wait for all effects to run

        return ret;
    };

    const sellList = { country: 'CZ', providers: [sellInvity] };

    const mockCatalogResponse = (json: unknown) => ({
        json: () => Promise.resolve(json),
        ok: true,
    });

    // Every catalog answers with the coin info, except the sell catalog, which lists a provider.
    const mockCatalogFetch = (
        getSellListResponse = () => Promise.resolve(mockCatalogResponse(sellList)),
    ) =>
        jest
            .fn()
            .mockImplementation((url: string) =>
                url.includes('/api/v3/sell/list')
                    ? getSellListResponse()
                    : Promise.resolve(
                          mockCatalogResponse({ coins: {}, platforms: {}, config: {} }),
                      ),
            );

    const getFetchedPaths = () =>
        jest
            .mocked(global.fetch)
            .mock.calls.map(([url]) => new URL(url as string).pathname)
            .sort();

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
        global.fetch = mockCatalogFetch();
    });

    it('is loading until the sell catalog loads', async () => {
        const pendingSellList = createDeferred<ReturnType<typeof mockCatalogResponse>>();
        global.fetch = mockCatalogFetch(() => pendingSellList.promise);
        const services = initServices();
        const { result } = await renderUseSellData(services);

        expect(result.current).toMatchObject({ isLoading: true, hasProviders: false });

        await act(async () => {
            pendingSellList.resolve(mockCatalogResponse(sellList));
            await pendingSellList.promise;
        });

        await waitFor(() =>
            expect(result.current).toMatchObject({ isLoading: false, hasProviders: true }),
        );
    });

    it('is loading until the coin info loads', async () => {
        const pendingInfo = createDeferred<ReturnType<typeof mockCatalogResponse>>();
        const catalogFetch = mockCatalogFetch();
        global.fetch = jest
            .fn()
            .mockImplementation((url: string) =>
                url.includes('/api/info') ? pendingInfo.promise : catalogFetch(url),
            );
        const services = initServices();
        const { result } = await renderUseSellData(services);

        await waitFor(() => expect(result.current.hasProviders).toBe(true));
        expect(result.current.isLoading).toBe(true);

        await act(async () => {
            pendingInfo.resolve(mockCatalogResponse({ coins: {}, platforms: {}, config: {} }));
            await pendingInfo.promise;
        });

        await waitFor(() => expect(result.current.isLoading).toBe(false));
    });

    it('loads only the coin info and the sell catalog', async () => {
        const services = initServices();
        const { result } = await renderUseSellData(services);

        await waitFor(() => expect(result.current.hasProviders).toBe(true));
        expect(getFetchedPaths()).toEqual(['/api/info', '/api/v3/sell/list']);
    });

    it('settles without providers when the sell catalog fails', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        global.fetch = mockCatalogFetch(() => Promise.reject(new Error('offline')));
        const services = initServices();
        const { result } = await renderUseSellData(services);

        await waitFor(() =>
            expect(result.current).toMatchObject({ isLoading: false, hasProviders: false }),
        );
    });

    it('refetches the sell catalog and reloads the coin info on Retry', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        global.fetch = mockCatalogFetch(() => Promise.reject(new Error('offline')));
        const services = initServices();
        const { result } = await renderUseSellData(services);
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        global.fetch = mockCatalogFetch();

        await act(async () => {
            await result.current.refetch();
        });

        await waitFor(() => expect(result.current.hasProviders).toBe(true));
        expect(getFetchedPaths()).toEqual(['/api/info', '/api/v3/sell/list']);
    });
});
