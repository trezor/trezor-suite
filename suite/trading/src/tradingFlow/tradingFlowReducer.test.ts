import { type Route, routerLocationChange } from '@suite/router';
import { createRouterStateMockForRoute } from '@suite/router/mocks';

import {
    type TradingFlowReturnRoute,
    type TradingFlowState,
    tradingFlowReducer,
} from './tradingFlowReducer';

const returnRoute: TradingFlowReturnRoute = { routeName: 'wallet-trade' };

const stateWithReturnRoute: TradingFlowState = { returnRoute };

const changeLocation = (state: TradingFlowState, routeName: Route['name']) =>
    tradingFlowReducer(state, routerLocationChange(createRouterStateMockForRoute(routeName)));

describe('tradingFlowReducer', () => {
    it.each<Route['name']>([
        'wallet-trading-buy-confirm',
        'wallet-trading-buy-detail',
        'wallet-trading-sell-confirm',
        'wallet-trading-sell-detail',
        'wallet-trading-exchange-confirm',
        'wallet-trading-exchange-approval',
        'wallet-trading-exchange-allowance',
        'wallet-trading-exchange-detail',
        'wallet-trading-redirect',
    ])('keeps the return route on the flow route %s', routeName => {
        expect(changeLocation(stateWithReturnRoute, routeName).returnRoute).toEqual(returnRoute);
    });

    it('keeps the return route while a foreground app is open', () => {
        expect(changeLocation(stateWithReturnRoute, 'suite-switch-device').returnRoute).toEqual(
            returnRoute,
        );
    });

    it.each<Route['name']>([
        'wallet-trade',
        'wallet-index',
        'wallet-trading-buy',
        'wallet-trading-sell',
        'wallet-trading-exchange',
        'wallet-trading-transactions',
    ])('clears the return route on the non-flow route %s', routeName => {
        expect(changeLocation(stateWithReturnRoute, routeName).returnRoute).toBeUndefined();
    });
});
