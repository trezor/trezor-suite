import { type BuyTradeQuoteRequest, type CryptoId } from 'invity-api';
import { combineReducers } from 'redux';

import { type SelectedAccountState, selectedAccountReducer } from '@suite/account';
import { MODAL_CONTEXT_NONE, type State as ModalState, modalReducer } from '@suite/modal';
import {
    type LocationChangePayload,
    type RouterState,
    routerLocationChange,
    routerReducer,
} from '@suite/router';
import { createRouterStateMockForRoute, getRequiredRoute } from '@suite/router/mocks';
import { type TradingFlowState, tradingFlowActions, tradingFlowReducer } from '@suite/trading';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type ApprovalFlowState,
    type TradingFormsState,
    type TradingState,
    buyFormActions,
    createInstallTradeApiKey,
    createSaltedTradeApiKey,
    initialState,
    prepareTradingReducer,
    tradeApi,
    tradingActions,
    tradingBuyActions,
    tradingExchangeActions,
    tradingFormsReducer,
    tradingSellActions,
} from '@suite-common/trading';
import { mockBuyQuote } from '@suite-common/trading/mocks';
import { type AccountsState, prepareAccountsReducer } from '@suite-common/wallet-core';
import { mockSetAccountAddMetadata } from '@suite-common/wallet-core/mocks';
import { type AccountKey, type SelectedAccountStatus } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { ACCOUNT } from '#src/actions/wallet/trading/__fixtures__/tradingCommonActions/store';
import { tradingMiddleware } from '#src/middlewares/wallet/tradingMiddleware';
import suiteReducer, { type SuiteState } from '#src/reducers/suite/suiteReducer';

import { tradingMiddlewareFixtures } from './__fixtures__/tradingMiddleware';

jest.spyOn(tradeApi, 'setApiKey').mockImplementation(() => {});

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});
const accountsReducer = prepareAccountsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    actions: { setAccountAddMetadata: mockSetAccountAddMetadata() },
    reducers: { storageLoadAccounts: mockReducer() },
});
type StoreState = {
    wallet: {
        trading: TradingState;
        selectedAccount: SelectedAccountState;
        accounts: AccountsState;
    };
    suite: SuiteState;
    tradingFlow: TradingFlowState;
    tradingForms: TradingFormsState;
    router: RouterState;
    modal: ModalState;
};
const RECEIVE_ACCOUNT = {
    ...ACCOUNT,
    descriptor: asAccountDescriptor('receiveDescriptor'),
    key: mockAccountKey({ descriptor: 'receiveDescriptor' }),
};
const accounts = [ACCOUNT, RECEIVE_ACCOUNT];

interface Args {
    trading?: TradingState;
    selectedAccount?: SelectedAccountStatus;
    settings?: SuiteState;
    router?: RouterState;
    modal?: ModalState;
}

type State = {
    wallet: {
        trading: Partial<TradingState>;
        selectedAccount: SelectedAccountStatus;
        accounts: AccountsState;
    };
    suite: { settings: { debug: { tradeServerEnvironment: 'dev' } } };
    router: RouterState;
    modal: ModalState;
};

const getInitialState = ({ trading, selectedAccount, router }: Args = {}): State => ({
    wallet: {
        trading: trading ?? {},
        selectedAccount:
            selectedAccount ??
            ({
                status: 'loaded',
                account: ACCOUNT,
            } as SelectedAccountStatus),
        accounts,
    },
    suite: {
        settings: {
            debug: {
                tradeServerEnvironment: 'dev',
            },
        },
    },
    router: router ?? tradingMiddlewareFixtures.DEFAULT_ROUTE,
    modal: modalReducer({ context: MODAL_CONTEXT_NONE }, { type: 'init' }),
});

const initStore = (state: State) => {
    const { settings } = state.suite;
    const { trading, selectedAccount } = state.wallet;

    return createTestCompositionRoot<void, StoreState>({
        reducer: combineReducers({
            wallet: combineReducers({
                trading: tradingReducer,
                selectedAccount: selectedAccountReducer,
                accounts: accountsReducer,
            }),
            suite: suiteReducer,
            tradingFlow: tradingFlowReducer,
            tradingForms: tradingFormsReducer,
            router: routerReducer,
            modal: modalReducer,
        }),
        preloadedState: {
            wallet: {
                trading: {
                    ...initialState,
                    ...trading,
                },
                selectedAccount,
                accounts,
            },
            suite: {
                settings,
            },
            tradingFlow: { returnRoute: undefined },
            router: state.router ? { ...state.router } : {},
            modal: state.modal ? { ...state.modal } : {},
        },
        middleware: [tradingMiddleware],
    }).services.store;
};

describe('tradingMiddleware', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    const mockedModalAccountKey = mockAccountKey({ descriptor: 'mockedKey' });

    it.each<[string, AccountKey | undefined, LocationChangePayload]>([
        [
            'should stay modalAccountKey stable',
            mockedModalAccountKey,
            tradingMiddlewareFixtures.TRADING_SELL_ROUTE,
        ],
        [
            'should clean modalAccountKey when trading is abandoned',
            undefined,
            {
                ...tradingMiddlewareFixtures.DEFAULT_ROUTE,
                pathname: '/',
                app: 'dashboard',
                route: getRequiredRoute('suite-index'),
                params: { modal: undefined, networkSymbol: undefined },
            },
        ],
    ])('%s', (_, result, routeChange) => {
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    modalAccountKey: mockedModalAccountKey,
                },
                router: tradingMiddlewareFixtures.TRADING_SELL_ROUTE,
            }),
        );

        // go away from trading
        store.dispatch(routerLocationChange({ ...routeChange }));

        expect(store.getState().wallet.trading.modalAccountKey).toEqual(result);
    });

    type TradingRouterTestFixture = [
        string,
        { cryptoId: CryptoId | undefined; key: AccountKey | undefined },
        RouterState,
        LocationChangePayload,
    ];
    it.each<TradingRouterTestFixture>([
        [
            'should keep prefilledFromAccount when route is changed from sell to buy',
            {
                cryptoId: 'bitcoin' as CryptoId,
                key: 'descriptor' as AccountKey,
            },
            tradingMiddlewareFixtures.TRADING_BUY_ROUTE,
            tradingMiddlewareFixtures.TRADING_SELL_ROUTE,
        ],
        [
            'should keep prefilledFromAccount when route is changed from buy to sell',
            {
                cryptoId: 'bitcoin' as CryptoId,
                key: 'descriptor' as AccountKey,
            },
            tradingMiddlewareFixtures.TRADING_SELL_ROUTE,
            tradingMiddlewareFixtures.TRADING_BUY_ROUTE,
        ],
        [
            'should clean prefilledFromCryptoId when route is trading abandoned',
            {
                cryptoId: undefined,
                key: undefined,
            },
            tradingMiddlewareFixtures.TRADING_SELL_ROUTE,
            tradingMiddlewareFixtures.DEFAULT_ROUTE,
        ],
        [
            'should prefilledFromCryptoId stay stable when is page changed to the same',
            {
                cryptoId: 'bitcoin' as CryptoId,
                key: 'descriptor' as AccountKey,
            },
            tradingMiddlewareFixtures.TRADING_SELL_ROUTE,
            tradingMiddlewareFixtures.TRADING_SELL_ROUTE,
        ],
    ])('%s', (_, result, routeDefault, routeChange) => {
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    prefilledFromAccount: {
                        cryptoId: 'bitcoin' as CryptoId,
                        key: 'descriptor' as AccountKey, // Todo: create properly via `createAccountKey()`
                    },
                },
                router: routeDefault,
            }),
        );

        store.dispatch(routerLocationChange({ ...routeChange }));

        expect(store.getState().wallet.trading.prefilledFromAccount).toEqual(result);
    });

    it('should keep trading account keys when route is changed between non-trading routes', () => {
        const boundAccountKey = mockAccountKey({ descriptor: 'boundaccountkey' });
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    buy: { ...initialState.buy, tradingAccountKey: boundAccountKey },
                    sell: { ...initialState.sell, tradingAccountKey: boundAccountKey },
                    exchange: { ...initialState.exchange, tradingAccountKey: boundAccountKey },
                },
                router: tradingMiddlewareFixtures.WALLET_INDEX_ROUTE,
            }),
        );

        store.dispatch(routerLocationChange({ ...tradingMiddlewareFixtures.DEFAULT_ROUTE }));

        const { buy, sell, exchange } = store.getState().wallet.trading;

        expect([buy.tradingAccountKey, sell.tradingAccountKey, exchange.tradingAccountKey]).toEqual(
            [boundAccountKey, boundAccountKey, boundAccountKey],
        );
    });

    it('should keep trading account keys when the trading flow returns to its return route', () => {
        const boundAccountKey = mockAccountKey({ descriptor: 'boundaccountkey' });
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    exchange: { ...initialState.exchange, tradingAccountKey: boundAccountKey },
                },
                router: tradingMiddlewareFixtures.TRADING_EXCHANGE_CONFIRM_ROUTE,
            }),
        );
        store.dispatch(tradingFlowActions.setReturnRoute({ routeName: 'wallet-index' }));

        store.dispatch(routerLocationChange({ ...tradingMiddlewareFixtures.WALLET_INDEX_ROUTE }));

        expect(store.getState().wallet.trading.exchange.tradingAccountKey).toBe(boundAccountKey);
    });

    it('should reset trading account keys when the trading flow is left to another route', () => {
        const boundAccountKey = mockAccountKey({ descriptor: 'boundaccountkey' });
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    exchange: { ...initialState.exchange, tradingAccountKey: boundAccountKey },
                },
                router: tradingMiddlewareFixtures.TRADING_EXCHANGE_CONFIRM_ROUTE,
            }),
        );
        store.dispatch(tradingFlowActions.setReturnRoute({ routeName: 'wallet-trade' }));

        store.dispatch(routerLocationChange({ ...tradingMiddlewareFixtures.WALLET_INDEX_ROUTE }));

        expect(store.getState().wallet.trading.exchange.tradingAccountKey).toBeUndefined();
    });

    it('should reset trading account keys when a trading form is entered from outside the trading section', () => {
        const boundAccountKey = mockAccountKey({ descriptor: 'boundaccountkey' });
        const prefilledAccountKey = mockAccountKey({ descriptor: 'prefilledaccountkey' });
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    exchange: { ...initialState.exchange, tradingAccountKey: boundAccountKey },
                    prefilledFromAccount: { key: prefilledAccountKey, cryptoId: undefined },
                },
                router: tradingMiddlewareFixtures.WALLET_INDEX_ROUTE,
            }),
        );

        store.dispatch(
            routerLocationChange({ ...tradingMiddlewareFixtures.TRADING_EXCHANGE_ROUTE }),
        );

        const { exchange, prefilledFromAccount } = store.getState().wallet.trading;

        expect(exchange.tradingAccountKey).toBeUndefined();
        expect(prefilledFromAccount.key).toBe(prefilledAccountKey);
    });

    it('should keep trading account keys when a confirm route is entered from outside the trading section', () => {
        const boundAccountKey = mockAccountKey({ descriptor: 'boundaccountkey' });
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    exchange: { ...initialState.exchange, tradingAccountKey: boundAccountKey },
                },
                router: tradingMiddlewareFixtures.WALLET_INDEX_ROUTE,
            }),
        );

        store.dispatch(
            routerLocationChange({ ...tradingMiddlewareFixtures.TRADING_EXCHANGE_CONFIRM_ROUTE }),
        );

        expect(store.getState().wallet.trading.exchange.tradingAccountKey).toBe(boundAccountKey);
    });

    const approvalFlow: ApprovalFlowState = { steps: ['approve', 'swap'], sentTxids: {} };

    it.each([
        ['clears', 'the form', tradingMiddlewareFixtures.TRADING_EXCHANGE_ROUTE, undefined],
        [
            'keeps',
            'the confirm route',
            tradingMiddlewareFixtures.TRADING_EXCHANGE_CONFIRM_ROUTE,
            approvalFlow,
        ],
    ] as const)(
        '%s the approval flow when %s is entered from the approval route',
        (_, __, routeChange, expected) => {
            const store = initStore(
                getInitialState({
                    trading: {
                        ...initialState,
                        exchange: {
                            ...initialState.exchange,
                            approvalFlow,
                        },
                    },
                    router: tradingMiddlewareFixtures.TRADING_EXCHANGE_APPROVAL_ROUTE,
                }),
            );

            store.dispatch(routerLocationChange({ ...routeChange }));

            expect(store.getState().wallet.trading.exchange.approvalFlow).toEqual(expected);
        },
    );

    it('clears the approval flow when the trading flow returns to its return route', () => {
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    exchange: { ...initialState.exchange, approvalFlow },
                },
                router: tradingMiddlewareFixtures.TRADING_EXCHANGE_APPROVAL_ROUTE,
            }),
        );
        store.dispatch(tradingFlowActions.setReturnRoute({ routeName: 'wallet-index' }));

        store.dispatch(routerLocationChange({ ...tradingMiddlewareFixtures.WALLET_INDEX_ROUTE }));

        expect(store.getState().wallet.trading.exchange.approvalFlow).toBeUndefined();
    });

    it('should reset trading account keys when the trading redirect is entered from outside the trading section', () => {
        const boundAccountKey = mockAccountKey({ descriptor: 'boundaccountkey' });
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    exchange: { ...initialState.exchange, tradingAccountKey: boundAccountKey },
                },
                router: tradingMiddlewareFixtures.WALLET_INDEX_ROUTE,
            }),
        );

        store.dispatch(
            routerLocationChange({ ...tradingMiddlewareFixtures.TRADING_REDIRECT_ROUTE }),
        );

        expect(store.getState().wallet.trading.exchange.tradingAccountKey).toBeUndefined();
    });

    it('should keep the quote request prepared by the trading redirect when the form is entered', () => {
        const prefilledAccountKey = mockAccountKey({ descriptor: 'prefilledaccountkey' });
        const quotesRequest: BuyTradeQuoteRequest = {
            wantCrypto: false,
            fiatCurrency: 'EUR',
            receiveCurrency: 'bitcoin' as CryptoId,
            fiatStringAmount: '10',
            country: 'CZ',
        };
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    buy: { ...initialState.buy, quotesRequest },
                    prefilledFromAccount: { key: prefilledAccountKey, cryptoId: undefined },
                },
                router: tradingMiddlewareFixtures.TRADING_REDIRECT_ROUTE,
            }),
        );

        store.dispatch(routerLocationChange({ ...tradingMiddlewareFixtures.TRADING_BUY_ROUTE }));

        expect(store.getState().wallet.trading.buy.quotesRequest).toEqual(quotesRequest);
        expect(store.getState().wallet.trading.buy.tradingAccountKey).toBe(prefilledAccountKey);
    });

    it.each([
        ['sell' as const, 'buy' as const, tradingMiddlewareFixtures.TRADING_BUY_ROUTE],
        ['buy' as const, 'sell' as const, tradingMiddlewareFixtures.TRADING_SELL_ROUTE],
    ])(
        'should not carry the %s account key over to %s when the form is entered from outside the trading section',
        (source, target, route) => {
            const boundAccountKey = mockAccountKey({ descriptor: 'boundaccountkey' });
            const trading: TradingState = {
                ...initialState,
                [source]: { ...initialState[source], tradingAccountKey: boundAccountKey },
            };
            const store = initStore(
                getInitialState({
                    trading,
                    router: tradingMiddlewareFixtures.WALLET_INDEX_ROUTE,
                }),
            );

            store.dispatch(routerLocationChange({ ...route }));

            expect(store.getState().wallet.trading[target].tradingAccountKey).toBeUndefined();
            expect(store.getState().wallet.trading[source].tradingAccountKey).toBeUndefined();
        },
    );

    it('should keep the sell account key when the sell form is entered back from the sell confirm route', () => {
        const buyAccountKey = mockAccountKey({ descriptor: 'buyaccountkey' });
        const sellAccountKey = mockAccountKey({ descriptor: 'sellaccountkey' });
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    buy: { ...initialState.buy, tradingAccountKey: buyAccountKey },
                    sell: { ...initialState.sell, tradingAccountKey: sellAccountKey },
                },
                router: tradingMiddlewareFixtures.TRADING_SELL_CONFIRM_ROUTE,
            }),
        );

        store.dispatch(routerLocationChange({ ...tradingMiddlewareFixtures.TRADING_SELL_ROUTE }));

        expect(store.getState().wallet.trading.sell.tradingAccountKey).toBe(sellAccountKey);
    });

    it.each([
        ['buy' as const, tradingMiddlewareFixtures.TRADING_BUY_ROUTE],
        ['sell' as const, tradingMiddlewareFixtures.TRADING_SELL_ROUTE],
        ['exchange' as const, tradingMiddlewareFixtures.TRADING_EXCHANGE_ROUTE],
    ])(
        'should set activeSection to %s and clean transaction id when route is changed',
        (section, route) => {
            const store = initStore(
                getInitialState({
                    trading: {
                        ...initialState,
                    },
                    router: {
                        ...getInitialState().router,
                    },
                }),
            );

            // go to trading
            store.dispatch(routerLocationChange({ ...route }));

            expect(store.getState().wallet.trading.activeSection).toEqual(section);
            expect(store.getState().wallet.trading[section].transactionId).toBeUndefined();
        },
    );

    it.each([
        ['sell' as const, 'buy' as const, tradingMiddlewareFixtures.TRADING_SELL_CONFIRM_ROUTE],
        [
            'exchange' as const,
            'buy' as const,
            tradingMiddlewareFixtures.TRADING_EXCHANGE_DETAIL_ROUTE,
        ],
        ['buy' as const, 'exchange' as const, tradingMiddlewareFixtures.TRADING_BUY_DETAIL_ROUTE],
    ])(
        'should set activeSection to %s on the other routes of the section',
        (section, previousSection, route) => {
            const store = initStore(
                getInitialState({ trading: { ...initialState, activeSection: previousSection } }),
            );

            store.dispatch(routerLocationChange({ ...route }));

            expect(store.getState().wallet.trading.activeSection).toEqual(section);
        },
    );

    it.each([
        ['sell' as const, tradingMiddlewareFixtures.TRADING_SELL_ROUTE],
        ['exchange' as const, tradingMiddlewareFixtures.TRADING_EXCHANGE_ROUTE],
    ])('should set the API key of the selected account when the %s form is entered', (_, route) => {
        const store = initStore(getInitialState());

        store.dispatch(routerLocationChange({ ...route }));

        expect(tradeApi.setApiKey).toHaveBeenLastCalledWith(
            createSaltedTradeApiKey({
                descriptor: ACCOUNT.descriptor,
                salt: store.getState().wallet.trading.tradeApiInstallSalt ?? '',
            }),
        );
    });

    it('should set the anonymous API key when the swap form is entered without an account', () => {
        const createAnonymousApiKey = jest.spyOn(tradeApi, 'createAnonymousApiKey');
        const store = initStore(getInitialState({ selectedAccount: { status: 'none' } }));

        store.dispatch(
            routerLocationChange({ ...tradingMiddlewareFixtures.TRADING_EXCHANGE_ROUTE }),
        );

        expect(createAnonymousApiKey).toHaveBeenCalled();
    });

    it('should not set the API key on a route outside the trading sections', () => {
        const store = initStore(getInitialState());

        store.dispatch(routerLocationChange({ ...tradingMiddlewareFixtures.WALLET_INDEX_ROUTE }));

        expect(tradeApi.setApiKey).not.toHaveBeenCalled();
    });

    it('should set buy trading and receive account keys from prefilled account on buy route', () => {
        const accountKey = mockAccountKey({ descriptor: 'prefilledaccountkey' });
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                    prefilledFromAccount: {
                        cryptoId: 'bitcoin' as CryptoId,
                        key: accountKey,
                    },
                },
                router: {
                    ...getInitialState().router,
                },
            }),
        );

        store.dispatch(routerLocationChange({ ...tradingMiddlewareFixtures.TRADING_BUY_ROUTE }));

        expect(store.getState().wallet.trading.buy.tradingAccountKey).toEqual(accountKey);
        expect(store.getState().wallet.trading.buy.receiveAccountKey).toEqual(accountKey);
    });

    it.each([
        [tradingExchangeActions.setTradingAccountKey.type, 'exchange' as const],
        [tradingSellActions.setTradingAccountKey.type, 'sell' as const],
    ])('should create new invity API key when action %s is called', (action, section) => {
        const store = initStore(
            getInitialState({
                trading: {
                    ...initialState,
                },
                router: {
                    ...getInitialState().router,
                },
            }),
        );

        // go to trading
        store.dispatch({
            type: action,
            payload: 'btc-descriptor',
        });

        expect(tradeApi.setApiKey).toHaveBeenCalledTimes(1);
        expect(store.getState().wallet.trading[section].tradingAccountKey).toEqual(
            'btc-descriptor',
        );
    });

    it('sets the API key of the buy receive account and falls back to the install key for a custom address', () => {
        const store = initStore(
            getInitialState({
                trading: { ...initialState, activeSection: 'buy' },
                router: { ...getInitialState().router },
            }),
        );
        const getInstallSalt = () => store.getState().wallet.trading.tradeApiInstallSalt ?? '';

        store.dispatch(tradingBuyActions.setReceiveAccountKey(RECEIVE_ACCOUNT.key));
        expect(tradeApi.setApiKey).toHaveBeenLastCalledWith(
            createSaltedTradeApiKey({
                descriptor: RECEIVE_ACCOUNT.descriptor,
                salt: getInstallSalt(),
            }),
        );

        store.dispatch(tradingBuyActions.setReceiveAccountKey(undefined));
        expect(tradeApi.setApiKey).toHaveBeenLastCalledWith(
            createInstallTradeApiKey(getInstallSalt()),
        );
    });

    it('keeps the selected buy destination on confirmation even with a stale legacy account', () => {
        const store = initStore(
            getInitialState({
                trading: { ...initialState, activeSection: 'buy' },
                router: tradingMiddlewareFixtures.TRADING_BUY_ROUTE,
            }),
        );
        const quote = mockBuyQuote({ exchange: 'provider' });
        const confirm = routerLocationChange(
            createRouterStateMockForRoute('wallet-trading-buy-confirm'),
        );
        store.dispatch(tradingBuyActions.setReceiveAccountKey(ACCOUNT.key));
        const salt = store.getState().wallet.trading.tradeApiInstallSalt ?? '';
        const expected = createSaltedTradeApiKey({ descriptor: RECEIVE_ACCOUNT.descriptor, salt });

        store.dispatch(
            buyFormActions.quoteSelected({
                quote,
                receive: {
                    type: 'account',
                    accountKey: RECEIVE_ACCOUNT.key,
                    address: 'account-address',
                },
            }),
        );
        expect(tradeApi.setApiKey).toHaveBeenLastCalledWith(expected);
        store.dispatch(confirm);
        expect(tradeApi.setApiKey).toHaveBeenLastCalledWith(expected);

        store.dispatch(
            buyFormActions.quoteSelected({
                quote,
                receive: { type: 'external', address: 'custom-address' },
            }),
        );
        expect(tradeApi.setApiKey).toHaveBeenLastCalledWith(createInstallTradeApiKey(salt));
        store.dispatch(confirm);
        expect(tradeApi.setApiKey).toHaveBeenLastCalledWith(createInstallTradeApiKey(salt));
    });

    it('updates the buy API key and clears stale receive details on a custom address', () => {
        const store = initStore(
            getInitialState({
                trading: { ...initialState, activeSection: 'buy' },
                router: { ...getInitialState().router },
            }),
        );

        const accountReceive = {
            receiveAccountKey: RECEIVE_ACCOUNT.key,
            receiveAddress: 'account-address',
            extraField: 'memo',
        };
        store.dispatch(tradingBuyActions.setReceiveInfo(accountReceive));

        expect(store.getState().wallet.trading.buy).toMatchObject(accountReceive);
        const salt = store.getState().wallet.trading.tradeApiInstallSalt ?? '';
        expect(tradeApi.setApiKey).toHaveBeenLastCalledWith(
            createSaltedTradeApiKey({ descriptor: RECEIVE_ACCOUNT.descriptor, salt }),
        );

        const customReceive = {
            receiveAccountKey: undefined,
            receiveAddress: 'custom-address',
            extraField: undefined,
        };
        store.dispatch(tradingBuyActions.setReceiveInfo(customReceive));

        expect(store.getState().wallet.trading.buy).toMatchObject(customReceive);
        expect(tradeApi.setApiKey).toHaveBeenLastCalledWith(createInstallTradeApiKey(salt));
    });

    it.each([
        ['exchange' as const, 1],
        ['sell' as const, 1],
        ['buy' as const, 1],
    ])(
        'should create new invity API key when the %s section is bound to an account',
        (type, calls) => {
            const store = initStore(
                getInitialState({
                    trading: {
                        ...initialState,
                    },
                    router: {
                        ...getInitialState().router,
                    },
                }),
            );

            store.dispatch(
                tradingActions.bindTradingAccount({
                    type,
                    accountKey: 'btc-descriptor' as AccountKey,
                }),
            );

            expect(tradeApi.setApiKey).toHaveBeenCalledTimes(calls);
        },
    );
});
