import { type SellFiatTrade } from 'invity-api';

import { locksReducer } from '@suite/locks';
import { modalReducer } from '@suite/modal';
import { type GotoThunkState, type SuiteRouterHistoryDep, routerReducer } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import {
    type TradingFlowReturnRoute,
    type TradingFlowRootState,
    tradingFlowActions,
    tradingFlowReducer,
} from '@suite/trading';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { type TradingTransactionSell, type TradingType } from '@suite-common/trading';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { useTradingDetailMissingTradeRedirect } from './useTradingDetailMissingTradeRedirect';

const trade: TradingTransactionSell = {
    tradeType: 'sell',
    date: '2026-09-03T00:00:00.000Z',
    key: 'orderId',
    sendAccountKey: undefined,
    data: { exchange: 'moonpay' } as SellFiatTrade,
};

type State = GotoThunkState & TradingFlowRootState;

const returnRoute: TradingFlowReturnRoute = {
    routeName: 'wallet-trade',
    params: { symbol: asNetworkSymbol('btc'), accountIndex: 0, accountType: 'normal' },
};

const renderRedirect = (
    tradeType: TradingType,
    hookTrade: TradingTransactionSell | undefined,
    flowReturnRoute?: TradingFlowReturnRoute,
) => {
    const suiteRouterHistory = { ...mockSuiteRouterHistory(), navigate: jest.fn() };
    const { services } = createTestCompositionRoot<WithServices<SuiteRouterHistoryDep>, State>({
        reducer: {
            router: routerReducer,
            locks: locksReducer,
            modal: modalReducer,
            tradingFlow: tradingFlowReducer,
        },
        services: () => ({ suiteRouterHistory }),
    });
    services.store.dispatch(tradingFlowActions.setReturnRoute(flowReturnRoute));
    renderHookWithStoreProvider(() => useTradingDetailMissingTradeRedirect(tradeType, hookTrade), {
        services,
    });

    return suiteRouterHistory;
};

describe('useTradingDetailMissingTradeRedirect', () => {
    it.each<[TradingType, string]>([
        ['buy', '/accounts/coinmarket/buy'],
        ['sell', '/accounts/coinmarket/sell'],
        ['exchange', '/accounts/coinmarket/exchange'],
    ])('redirects to the %s form when the trade is missing', (tradeType, pathname) => {
        const suiteRouterHistory = renderRedirect(tradeType, undefined);

        expect(suiteRouterHistory.navigate).toHaveBeenCalledTimes(1);
        expect(suiteRouterHistory.navigate).toHaveBeenCalledWith({ pathname, hash: '' });
    });

    it('redirects to the return route of the flow when the trade is missing', () => {
        const suiteRouterHistory = renderRedirect('sell', undefined, returnRoute);

        expect(suiteRouterHistory.navigate).toHaveBeenCalledTimes(1);
        expect(suiteRouterHistory.navigate).toHaveBeenCalledWith({
            pathname: '/accounts/trade',
            hash: '#/btc/0/normal',
        });
    });

    it('stays on the detail when the trade is found', () => {
        const suiteRouterHistory = renderRedirect('sell', trade);

        expect(suiteRouterHistory.navigate).not.toHaveBeenCalled();
    });
});
