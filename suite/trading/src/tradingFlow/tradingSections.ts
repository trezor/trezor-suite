import { type Route } from '@suite/router';
import { type TradingType } from '@suite-common/trading';

export type TradingSection = {
    form: Route['name'];
    detail: Route['name'];
    confirm: Route['name'];
    approval?: Route['name'];
    allowance?: Route['name'];
};

export const tradingSections = {
    buy: {
        form: 'wallet-trading-buy',
        detail: 'wallet-trading-buy-detail',
        confirm: 'wallet-trading-buy-confirm',
    },
    sell: {
        form: 'wallet-trading-sell',
        detail: 'wallet-trading-sell-detail',
        confirm: 'wallet-trading-sell-confirm',
    },
    exchange: {
        form: 'wallet-trading-exchange',
        detail: 'wallet-trading-exchange-detail',
        confirm: 'wallet-trading-exchange-confirm',
        approval: 'wallet-trading-exchange-approval',
        allowance: 'wallet-trading-exchange-allowance',
    },
} as const satisfies Record<TradingType, TradingSection>;

export const tradingFlowRoutes: Route['name'][] = [
    ...Object.values(tradingSections).flatMap(section =>
        Object.values(section).filter(route => route !== section.form),
    ),
    'wallet-trading-redirect',
];

const TRADING_TYPES: TradingType[] = ['buy', 'sell', 'exchange'];

export const getTradingTypeByFlowRoute = (routeName: Route['name'] | undefined) =>
    TRADING_TYPES.find(type => {
        const section: TradingSection = tradingSections[type];

        return (
            routeName !== undefined &&
            routeName !== section.form &&
            Object.values(section).includes(routeName)
        );
    });
