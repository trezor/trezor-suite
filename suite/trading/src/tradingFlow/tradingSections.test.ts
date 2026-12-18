import { type Route } from '@suite/router';
import { type TradingType } from '@suite-common/trading';

import { getTradingTypeByFlowRoute } from './tradingSections';

describe('getTradingTypeByFlowRoute', () => {
    it.each<[Route['name'], TradingType]>([
        ['wallet-trading-buy-confirm', 'buy'],
        ['wallet-trading-buy-detail', 'buy'],
        ['wallet-trading-sell-confirm', 'sell'],
        ['wallet-trading-sell-detail', 'sell'],
        ['wallet-trading-exchange-confirm', 'exchange'],
        ['wallet-trading-exchange-approval', 'exchange'],
        ['wallet-trading-exchange-allowance', 'exchange'],
        ['wallet-trading-exchange-detail', 'exchange'],
    ])('resolves %s to %s', (routeName, type) => {
        expect(getTradingTypeByFlowRoute(routeName)).toBe(type);
    });

    it.each<Route['name'] | undefined>([
        'wallet-trading-buy',
        'wallet-trading-exchange',
        'wallet-trading-redirect',
        'wallet-trading-transactions',
        'wallet-index',
        undefined,
    ])('resolves no type for %s', routeName => {
        expect(getTradingTypeByFlowRoute(routeName)).toBeUndefined();
    });
});
