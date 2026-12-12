import { type Store, combineReducers } from '@reduxjs/toolkit';

import { initialWalletSettingsState } from '@suite-common/wallet-core';
import { localeReducer } from '@suite-native/intl';
import { type TradingScreenParams } from '@suite-native/navigation';
import {
    createLightStore,
    createStaticReducer,
    renderHookWithStoreProvider,
} from '@suite-native/test-utils-store';
import { eth1NormalAccount } from '@suite-native/trading-fixtures';
import {
    type TradingRootState,
    selectActiveTradingType,
    selectEnabledTradingTypes,
    tradingActions,
    tradingSlice,
} from '@suite-native/trading-state';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { useActiveTradingTypeReaction } from './useActiveTradingTypeReaction';

type State = TradingRootState;

let mockUseRouteParams: TradingScreenParams;

jest.mock('@suite-native/trading-state', () => ({
    ...jest.requireActual('@suite-native/trading-state'),
    selectEnabledTradingTypes: jest.fn(),
}));

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useRoute: () => ({
        params: mockUseRouteParams,
    }),
}));

describe('useActiveTradingTypeReaction', () => {
    const castedSelectEnabledTradingTypes = selectEnabledTradingTypes as unknown as jest.Mock;
    const reducer = {
        locale: localeReducer,
        wallet: combineReducers({
            settings: createStaticReducer(initialWalletSettingsState),
            trading: tradingSlice.prepareReducer({
                actionTypes: { storageLoad: mockActionType('storageLoad') },
            }),
        }),
    } as const;

    const renderUseActiveTradingTypeReaction = (store: Store<State>) =>
        renderHookWithStoreProvider(() => useActiveTradingTypeReaction(), {
            services: { store },
        });

    beforeEach(() => {
        castedSelectEnabledTradingTypes.mockReturnValue(['buy', 'exchange', 'sell']);
        mockUseRouteParams = {};
    });

    it('should set buy active when only buy is allowed', async () => {
        castedSelectEnabledTradingTypes.mockReturnValue(['buy']);
        const store = createLightStore({ reducer });

        await renderUseActiveTradingTypeReaction(store);

        expect(selectActiveTradingType(store.getState())).toBe('buy');
    });

    it('should set exchange active when only exchange is allowed', async () => {
        castedSelectEnabledTradingTypes.mockReturnValue(['exchange']);
        const store = createLightStore({ reducer });

        await renderUseActiveTradingTypeReaction(store);

        expect(selectActiveTradingType(store.getState())).toBe('exchange');
    });

    it('should set sell active when only sell is allowed', async () => {
        castedSelectEnabledTradingTypes.mockReturnValue(['sell']);
        const store = createLightStore({ reducer });

        await renderUseActiveTradingTypeReaction(store);

        expect(selectActiveTradingType(store.getState())).toBe('sell');
    });

    it('should render with undefined navigation params', async () => {
        (mockUseRouteParams as any) = undefined;
        const store = createLightStore({ reducer });

        await expect(renderUseActiveTradingTypeReaction(store)).resolves.toBeDefined();
    });

    it('should clear activeTradingType on unmount', async () => {
        const store = createLightStore({ reducer });
        const { unmount } = await renderUseActiveTradingTypeReaction(store);

        await unmount();

        expect(selectActiveTradingType(store.getState())).toBeUndefined();
    });

    describe('with trading type specified by navigation params', () => {
        it('reopens Buy after a manual tab change when another Buy request arrives', async () => {
            mockUseRouteParams = { tradingType: 'buy' };
            const store = createLightStore({ reducer });
            const { rerender } = await renderUseActiveTradingTypeReaction(store);

            store.dispatch(tradingActions.setActiveTradingType('exchange'));
            expect(selectActiveTradingType(store.getState())).toBe('exchange');

            mockUseRouteParams = {
                tradingType: 'buy',
                prefillReceive: { cryptoId: 'ethereum', accountKey: eth1NormalAccount.key },
            };
            await rerender({});

            expect(selectActiveTradingType(store.getState())).toBe('buy');
        });

        it('should set buy active when buy is specified', async () => {
            mockUseRouteParams.tradingType = 'buy';
            const store = createLightStore({ reducer });

            await renderUseActiveTradingTypeReaction(store);

            expect(selectActiveTradingType(store.getState())).toBe('buy');
        });

        it('should set exchange active when exchange is specified', async () => {
            mockUseRouteParams.tradingType = 'exchange';
            const store = createLightStore({ reducer });

            await renderUseActiveTradingTypeReaction(store);

            expect(selectActiveTradingType(store.getState())).toBe('exchange');
        });

        it('should set sell active when sell is specified', async () => {
            mockUseRouteParams.tradingType = 'sell';
            const store = createLightStore({ reducer });

            await renderUseActiveTradingTypeReaction(store);

            expect(selectActiveTradingType(store.getState())).toBe('sell');
        });

        it('should fallback to buy when navigating to exchange but exchange is disabled', async () => {
            castedSelectEnabledTradingTypes.mockReturnValue(['buy']);
            mockUseRouteParams.tradingType = 'exchange';
            const store = createLightStore({ reducer });

            await renderUseActiveTradingTypeReaction(store);

            expect(selectActiveTradingType(store.getState())).toBe('buy');
        });

        it('should fallback to buy when navigating to sell but sell is disabled', async () => {
            mockUseRouteParams.tradingType = 'sell';
            castedSelectEnabledTradingTypes.mockReturnValue(['buy']);
            const store = createLightStore({ reducer });

            await renderUseActiveTradingTypeReaction(store);

            expect(selectActiveTradingType(store.getState())).toBe('buy');
        });
    });
});
