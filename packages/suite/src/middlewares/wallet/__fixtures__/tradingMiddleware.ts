import { createRouterStateMock, createRouterStateMockForRoute } from '@suite/router/mocks';
import { type WalletParams } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

const BTC_ACCOUNT_PARAMS: WalletParams = {
    symbol: asNetworkSymbol('btc'),
    accountIndex: 0,
    accountType: 'normal',
};

export const tradingMiddlewareFixtures = {
    TRADING_BUY_ROUTE: createRouterStateMockForRoute('wallet-trading-buy'),
    TRADING_BUY_DETAIL_ROUTE: createRouterStateMockForRoute('wallet-trading-buy-detail'),
    TRADING_SELL_ROUTE: createRouterStateMockForRoute('wallet-trading-sell'),
    TRADING_SELL_CONFIRM_ROUTE: createRouterStateMockForRoute('wallet-trading-sell-confirm'),
    TRADING_EXCHANGE_ROUTE: createRouterStateMockForRoute(
        'wallet-trading-exchange',
        BTC_ACCOUNT_PARAMS,
    ),
    TRADING_EXCHANGE_CONFIRM_ROUTE: createRouterStateMockForRoute(
        'wallet-trading-exchange-confirm',
        BTC_ACCOUNT_PARAMS,
    ),
    TRADING_EXCHANGE_APPROVAL_ROUTE: createRouterStateMockForRoute(
        'wallet-trading-exchange-approval',
        BTC_ACCOUNT_PARAMS,
    ),
    TRADING_EXCHANGE_DETAIL_ROUTE: createRouterStateMockForRoute(
        'wallet-trading-exchange-detail',
        BTC_ACCOUNT_PARAMS,
    ),
    TRADING_REDIRECT_ROUTE: createRouterStateMockForRoute('wallet-trading-redirect'),
    WALLET_INDEX_ROUTE: createRouterStateMockForRoute('wallet-index', BTC_ACCOUNT_PARAMS),
    DEFAULT_ROUTE: createRouterStateMock(),
};
