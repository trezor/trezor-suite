import { type UnknownAction } from '@reduxjs/toolkit';
import { type MiddlewareAPI, type Dispatch as ReduxDispatch } from 'redux';

import { type SelectedAccountRootState, selectFullSelectedAccount } from '@suite/account';
import {
    type Route,
    type RouterRootState,
    routerLocationChange,
    selectRouteName,
} from '@suite/router';
import {
    type TradingFlowRootState,
    type TradingSection,
    selectTradingFlowReturnRoute,
    tradingSections,
} from '@suite/trading';
import {
    type BuyFormRootState,
    TRADING_ANONYMOUS_ID,
    type TradingRootState,
    type TradingType,
    buyFormActions,
    selectHasSelectedBuyQuote,
    selectSelectedBuyReceiveAccount,
    selectTradeApiKeyAccount,
    selectTradingAccountKeyByTradeType,
    selectTradingActiveSection,
    selectTradingModalAccountKey,
    selectTradingPrefilledFromAccount,
    tradeApi,
    tradingActions,
    tradingBuyActions,
    tradingExchangeActions,
    tradingSellActions,
    tradingThunks,
} from '@suite-common/trading';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { type Dispatch } from '@trezor/redux-utils';

type TradingMiddlewareState = SelectedAccountRootState &
    BuyFormRootState &
    RouterRootState &
    TradingRootState &
    TradingFlowRootState &
    AccountsRootState;

const TRADING_ENTRY_ROUTES: Route['name'][] = [
    'wallet-trading-buy',
    'wallet-trading-sell',
    'wallet-trading-exchange',
    'wallet-trading-redirect',
];

const isTradingEntryRoute = (routeName: Route['name'] | undefined): boolean =>
    !!routeName && TRADING_ENTRY_ROUTES.includes(routeName);

const TRADING_TYPES: readonly TradingType[] = ['buy', 'sell', 'exchange'];

const getTradingSectionByRouteName = (
    routeName: Route['name'] | undefined,
): TradingType | undefined =>
    TRADING_TYPES.find(type => {
        const section: TradingSection = tradingSections[type];

        return routeName !== undefined && Object.values(section).includes(routeName);
    });

const isTradingSectionRoute = (routeName: Route['name'] | undefined): boolean =>
    !!getTradingSectionByRouteName(routeName) || routeName === 'wallet-trading-redirect';

const resetTradingAccountKeys = (dispatch: ReduxDispatch<UnknownAction>) => {
    dispatch(tradingExchangeActions.setTradingAccountKey(undefined));
    dispatch(tradingBuyActions.setTradingAccountKey(undefined));
    dispatch(tradingSellActions.setTradingAccountKey(undefined));
};

export const tradingMiddleware =
    (api: MiddlewareAPI<Dispatch, TradingMiddlewareState>) =>
    (next: ReduxDispatch<UnknownAction>) =>
    (action: UnknownAction): UnknownAction => {
        const prevState = api.getState();

        next(action);

        // get the new state after the action has been processed
        const nextState = api.getState();

        const isRouteChange = action.type === routerLocationChange.type;
        const routeSection = isRouteChange
            ? getTradingSectionByRouteName(selectRouteName(nextState))
            : undefined;

        if (isRouteChange) {
            const routeName = selectRouteName(nextState);
            const isTradingRoute = !!routeName?.includes('wallet-trading');
            const isBuyForm = routeName === 'wallet-trading-buy';
            const isBuy = routeSection === 'buy';
            const isSellForm = routeName === 'wallet-trading-sell';
            const isSell = routeSection === 'sell';
            const isExchangeForm = routeName === 'wallet-trading-exchange';
            const isExchangeCreationFlow = [
                'wallet-trading-exchange',
                'wallet-trading-exchange-confirm',
                'wallet-trading-exchange-approval',
                'wallet-trading-exchange-allowance',
            ].some(name => name === routeName);
            const nextModalAccountKey = selectTradingModalAccountKey(nextState);
            const prefilledFromAccount = selectTradingPrefilledFromAccount(nextState);

            // it is necessary to clear the state because it could affect the other modal state
            if (!isTradingRoute && nextModalAccountKey) {
                api.dispatch(tradingActions.setModalAccountKey(undefined));
                api.dispatch(tradingActions.setModalCryptoCurrency(undefined));
            }

            const hasEnteredTradingSection =
                !isTradingSectionRoute(selectRouteName(prevState)) &&
                isTradingEntryRoute(routeName);

            if (hasEnteredTradingSection) {
                resetTradingAccountKeys(api.dispatch);
            }

            const stateAfterReset = api.getState();

            if (routeSection && routeSection !== selectTradingActiveSection(stateAfterReset)) {
                api.dispatch(tradingActions.setTradingActiveSection(routeSection));
            }

            if (isBuyForm) {
                api.dispatch(tradingBuyActions.saveTransactionId(undefined));
                if (prefilledFromAccount.key) {
                    api.dispatch(tradingBuyActions.setTradingAccountKey(prefilledFromAccount.key));
                    api.dispatch(tradingBuyActions.setReceiveAccountKey(prefilledFromAccount.key));
                } else {
                    // When switching from sell tab, carry over the sell account key
                    const sellAccountKey = selectTradingAccountKeyByTradeType(
                        stateAfterReset,
                        'sell',
                    );
                    if (sellAccountKey) {
                        api.dispatch(tradingBuyActions.setTradingAccountKey(sellAccountKey));
                    }
                }
            } else if (isBuy && prefilledFromAccount.key) {
                api.dispatch(tradingBuyActions.setTradingAccountKey(prefilledFromAccount.key));
            }

            if (isSellForm) {
                api.dispatch(tradingSellActions.saveTransactionId(undefined));
                if (prefilledFromAccount.key) {
                    api.dispatch(tradingSellActions.setTradingAccountKey(prefilledFromAccount.key));
                } else {
                    // When switching from buy tab, carry over the buy account key
                    const buyAccountKey = selectTradingAccountKeyByTradeType(
                        stateAfterReset,
                        'buy',
                    );
                    if (buyAccountKey) {
                        api.dispatch(tradingSellActions.setTradingAccountKey(buyAccountKey));
                    }
                }
            } else if (isSell && prefilledFromAccount.key) {
                api.dispatch(tradingSellActions.setTradingAccountKey(prefilledFromAccount.key));
            }

            if (isExchangeCreationFlow) {
                api.dispatch(tradingExchangeActions.saveTransactionId(undefined));
            }

            const returnRoute = selectTradingFlowReturnRoute(prevState);
            const hasReturnedFromTradingFlow =
                returnRoute !== undefined && returnRoute.routeName === routeName;

            if (isExchangeForm || hasReturnedFromTradingFlow) {
                api.dispatch(tradingExchangeActions.clearApprovalFlow());
            }

            const hasLeftTradingSection =
                isTradingSectionRoute(selectRouteName(prevState)) &&
                !isTradingSectionRoute(routeName);

            if (hasLeftTradingSection && !hasReturnedFromTradingFlow) {
                resetTradingAccountKeys(api.dispatch);
                api.dispatch(
                    tradingActions.setTradingFromPrefilledAccount({
                        key: undefined,
                        cryptoId: undefined,
                    }),
                );
            }
        }

        // The trade API key follows the account of the section in use: buy keys by its receive account.
        const shouldUpdateTradeApiKey =
            !!routeSection ||
            buyFormActions.quoteSelected.match(action) ||
            tradingActions.bindTradingAccount.match(action) ||
            tradingExchangeActions.setTradingAccountKey.match(action) ||
            tradingSellActions.setTradingAccountKey.match(action) ||
            tradingBuyActions.setReceiveAccountKey.match(action) ||
            tradingBuyActions.setReceiveInfo.match(action);

        if (shouldUpdateTradeApiKey) {
            const activeSection = selectTradingActiveSection(api.getState());
            const account =
                activeSection === 'buy' && selectHasSelectedBuyQuote(api.getState())
                    ? selectSelectedBuyReceiveAccount(api.getState())
                    : selectTradeApiKeyAccount(
                          api.getState(),
                          activeSection,
                          selectFullSelectedAccount(prevState),
                      );

            if (account || activeSection === 'buy') {
                api.dispatch(tradingThunks.setTradeApiKeyThunk({ account }));
            } else {
                tradeApi.createAnonymousApiKey(TRADING_ANONYMOUS_ID);
            }
        }

        return action;
    };
