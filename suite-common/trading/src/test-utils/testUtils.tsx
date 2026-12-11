import { combineReducers } from '@reduxjs/toolkit';

import {
    type NetworksRootState,
    type NetworksState,
    networksReducer,
} from '@suite-common/networks';
import { type QueryClientDep, QueryClientProvider } from '@suite-common/react-query';
import {
    type RenderHookOptions,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
} from '@suite-common/test-utils';
import {
    type FiatRatesState,
    type WalletSettingsState,
    initialWalletSettingsState,
} from '@suite-common/wallet-core';
import { type WithServices } from '@trezor/redux-utils';

import { mockTradingQueryClient } from '../../mocks';
import { type TradingBuyCatalog } from '../queries/catalogs/useTradingBuyCatalogQuery';
import { type TradingExchangeCatalog } from '../queries/catalogs/useTradingExchangeCatalogQuery';
import { type TradingSellCatalog } from '../queries/catalogs/useTradingSellCatalogQuery';
import {
    type TradingState,
    initialState,
    tradingCommonReducer,
} from '../reducers/tradingCommonReducer';
import { regional } from '../regional';

/**
 * TODO This utility is a temporary solution to simplify testing of trading-related hooks and components.
 * Is should be moved to the correct place defined in the issue below.
 * @see https://github.com/trezor/trezor-suite/issues/25138
 */

export type TradingTestState = {
    wallet: {
        trading: TradingState;
    };
};

export type TradingTestStateWithWalletSettings = {
    wallet: {
        trading: TradingState;
        settings: WalletSettingsState;
        fiat: FiatRatesState;
    };
};

type State = {
    networks: NetworksState;
    wallet: {
        trading: TradingState;
        settings: { localCurrency: string };
        fiat: FiatRatesState;
    };
};

type RenderHookWithTradingStoreOptions<Props> = RenderHookOptions<Props> & {
    preloadedState?: (Partial<TradingTestStateWithWalletSettings> | Partial<TradingTestState>) &
        Partial<NetworksRootState>;
    /** The buy catalog in the query cache, which the buy screens read from its query. */
    buyCatalog?: TradingBuyCatalog;
    /** The sell catalog in the query cache, which the sell screens read from its query. */
    sellCatalog?: TradingSellCatalog;
    /** The exchange catalog in the query cache, which the exchange screens read from its query. */
    exchangeCatalog?: TradingExchangeCatalog;
};

/**
 * Creates a trading test state with proper structure.
 *
 * @param overrides - Partial TradingState to merge with initialState
 * @returns Complete TradingTestState ready for Redux store
 *
 * @example
 * ```ts
 * const state = createTradingTestState({
 *   currentProviderMetadata: mockProvider,
 *   buy: { ...initialState.buy, isLoading: true }
 * });
 * ```
 */
export const createTradingTestState = (
    overrides: Partial<TradingState> = {},
): TradingTestState => ({
    wallet: {
        trading: {
            ...initialState,
            ...overrides,
        },
    },
});

export const createTestStateWithWalletSettings = (
    overrides: Partial<TradingTestStateWithWalletSettings['wallet']> = {},
): TradingTestStateWithWalletSettings => ({
    wallet: {
        trading: initialState,
        settings: initialWalletSettingsState,
        fiat: {
            current: {},
            lastWeek: {},
            historic: {},
        },
        ...overrides,
    },
});

/**
 * Creates a partial buy catalog for testing.
 *
 * @param providerInfos - Map of provider name to BuyProviderInfo (or Partial for testing)
 * @returns A buy catalog for testing (with any type for flexibility)
 *
 * @example
 * ```ts
 * const buyCatalog = createBuyCatalog({
 *   changenow: getProviderMetadataFixture('changenow') as any
 * });
 * ```
 */
export const createBuyCatalog = (providerInfos: Record<string, any> = {}): any => ({
    buyInfo: {
        country: regional.UNKNOWN_COUNTRY,
        providers: Object.values(providerInfos),
        defaultAmountsOfFiatCurrencies: new Map(),
    },
    providerInfos,
    supportedCryptoCurrencies: new Set(),
    supportedFiatCurrencies: new Set(),
});

/**
 * Creates a partial exchange catalog for testing.
 *
 * @param providerInfos - Map of provider name to ExchangeProviderInfo (or Partial for testing)
 * @returns An exchange catalog for testing (with any type for flexibility)
 */
export const createExchangeCatalog = (providerInfos: Record<string, any> = {}): any => ({
    providerInfos,
    buyCryptoIds: new Set(),
    sellCryptoIds: new Set(),
});

/**
 * Creates a partial sell catalog for testing.
 *
 * @param providerInfos - Map of provider name to SellProviderInfo (or Partial for testing)
 * @returns A sell catalog for testing (with any type for flexibility)
 */
export const createSellCatalog = (providerInfos: Record<string, any> = {}): any => ({
    country: regional.UNKNOWN_COUNTRY,
    providerInfos,
    supportedCryptoCurrencies: new Set(),
    supportedFiatCurrencies: new Set(),
});

/**
 * Renders a hook with pre-configured trading Redux store.
 *
 * This utility automatically creates a Redux store with the trading reducer
 * and wraps the hook in a Provider. It returns the standard React Testing Library
 * hook result plus the test services; assert state through `services.store`.
 *
 * @template Result - Return type of the hook
 * @template Props - Props type for the hook (for rerendering)
 * @param callback - Hook function to test
 * @param options - Rendering options
 * @param options.preloadedState - Initial Redux state for the store
 * @param options.initialProps - Initial props to pass to the hook
 * @returns Hook result with additional `services` property (store in `services.store`)
 *
 * @example
 * ```ts
 * // Simple usage
 * const { result } = renderHookWithTradingStore(
 *   () => useMyHook('buy')
 * );
 *
 * // With the buy catalog in the query cache
 * const { result, services } = renderHookWithTradingStore(
 *   () => useProviderMetadataChangeEffect('buy', 'changenow', true),
 *   {
 *     buyCatalog: createBuyCatalog({
 *       changenow: mockProvider as BuyProviderInfo
 *     })
 *   }
 * );
 *
 * // With props for rerendering
 * const { result, rerender } = renderHookWithTradingStore<
 *   ReturnType<typeof useMyHook>,
 *   { provider: string }
 * >(
 *   ({ provider }) => useMyHook(provider),
 *   { initialProps: { provider: 'changenow' } }
 * );
 *
 * rerender({ provider: 'sideshift' });
 * ```
 */
export const renderHookWithTradingStore = <Result, Props = unknown>(
    callback: (props: Props) => Result,
    {
        preloadedState,
        buyCatalog,
        sellCatalog,
        exchangeCatalog,
        wrapper: Wrapper,
        ...options
    }: RenderHookWithTradingStoreOptions<Props> = {},
) => {
    const queryClient = mockTradingQueryClient({ buyCatalog, sellCatalog, exchangeCatalog });

    const { services } = createTestCompositionRoot<WithServices<QueryClientDep>, State>({
        reducer: combineReducers({
            networks: networksReducer,
            wallet: combineReducers({
                trading: tradingCommonReducer,
                settings: (state = { localCurrency: 'usd' }) => state,
                fiat: (
                    state = {
                        current: {},
                        lastWeek: {},
                        historic: {},
                    },
                ) => state,
            }),
        }),
        preloadedState: preloadedState || createTradingTestState(),
        // The same client as the provider below, so that thunks and hooks share one cache.
        services: () => ({ queryClient }),
    });

    return {
        ...renderHookWithStoreProvider(callback, {
            services,
            wrapper: ({ children }) => (
                <QueryClientProvider client={queryClient}>
                    {Wrapper ? <Wrapper>{children}</Wrapper> : children}
                </QueryClientProvider>
            ),
            ...options,
        }),
        services,
    };
};
