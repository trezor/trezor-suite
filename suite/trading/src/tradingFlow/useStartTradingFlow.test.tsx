import { type ReactNode } from 'react';

import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';

import {
    type TradingFlowReturnRoute,
    type TradingFlowRootState,
    selectTradingFlowReturnRoute,
    tradingFlowActions,
    tradingFlowReducer,
} from './tradingFlowReducer';
import { TradingFlowReturnRouteContext, useStartTradingFlow } from './useStartTradingFlow';

const returnRoute: TradingFlowReturnRoute = { routeName: 'wallet-trade' };

type WrapperProps = {
    children: ReactNode;
};

const renderStartTradingFlow = (contextReturnRoute?: TradingFlowReturnRoute) => {
    const { services } = createTestCompositionRoot<void, TradingFlowRootState>({
        reducer: { tradingFlow: tradingFlowReducer },
    });
    const { result } = renderHookWithStoreProvider(() => useStartTradingFlow(), {
        services,
        wrapper: ({ children }: WrapperProps) => (
            <TradingFlowReturnRouteContext.Provider value={contextReturnRoute}>
                {children}
            </TradingFlowReturnRouteContext.Provider>
        ),
    });

    return { result, store: services.store };
};

describe('useStartTradingFlow', () => {
    it('stores the return route of the embedding placement', () => {
        const { result, store } = renderStartTradingFlow(returnRoute);

        result.current();

        expect(selectTradingFlowReturnRoute(store.getState())).toEqual(returnRoute);
    });

    it('clears a stale return route when the flow starts outside an embed', () => {
        const { result, store } = renderStartTradingFlow();
        store.dispatch(tradingFlowActions.setReturnRoute(returnRoute));

        result.current();

        expect(selectTradingFlowReturnRoute(store.getState())).toBeUndefined();
    });
});
