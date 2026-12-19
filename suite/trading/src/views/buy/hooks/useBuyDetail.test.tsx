import { combineReducers } from '@reduxjs/toolkit';
import type { CryptoId } from 'invity-api';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { modalReducer } from '@suite/modal';
import { type GotoThunkState, type SuiteRouterHistoryDep, routerReducer } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { QueryClientProvider } from '@suite-common/react-query';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    type BuyCatalog,
    type TradingPrefilledFromAccount,
    type TradingRootState,
    type TradingTransactionBuy,
    selectTradingPrefilledFromAccount,
    tradingCommonReducer,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useBuyDetail } from './useBuyDetail';
import {
    type TradingFlowRootState,
    tradingFlowReducer,
} from '../../../tradingFlow/tradingFlowReducer';

const mockWatchTradeThunk = jest.fn((args: unknown) => {
    const thunk = () => Promise.resolve();

    return Object.assign(thunk, { args });
});

jest.mock('@suite-common/trading', () => {
    const actual = jest.requireActual('@suite-common/trading');

    return {
        ...actual,
        tradingThunks: {
            ...actual.tradingThunks,
            watchTradeThunk: (args: unknown) => mockWatchTradeThunk(args),
        },
    };
});

const FORM_ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const TRADE_ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const BITCOIN_CRYPTO_ID = 'bitcoin' as CryptoId;
const TRANSACTION_ID = 'payment-1';

const BUY_CATALOG: BuyCatalog = {
    buyInfo: { country: 'CZ', providers: [], defaultAmountsOfFiatCurrencies: new Map() },
    supportedCryptoCurrencies: new Set(),
    supportedFiatCurrencies: new Set(),
    providerInfos: {},
};

const TRADE: TradingTransactionBuy = {
    tradeType: 'buy',
    date: '2026-12-18T10:00:00.000Z',
    key: TRANSACTION_ID,
    selectedAccountKey: TRADE_ACCOUNT.key,
    receiveAccountKey: undefined,
    data: { paymentId: TRANSACTION_ID, exchange: 'provider1', status: 'SUBMITTED' },
};

type StateOverrides = {
    accounts?: Account[];
    buyAccountKey?: Account['key'];
    prefilledFromAccount?: TradingPrefilledFromAccount;
};

type State = GotoThunkState & TradingFlowRootState & TradingRootState & AccountsRootState;

type UseBuyDetailServices = DesktopAnalyticsDep & SuiteRouterHistoryDep;

const renderDetail = ({
    accounts = [FORM_ACCOUNT, TRADE_ACCOUNT],
    buyAccountKey,
    prefilledFromAccount = tradingInitialState.prefilledFromAccount,
}: StateOverrides = {}) => {
    const wallet: State['wallet'] = {
        accounts,
        trading: {
            ...tradingInitialState,
            trades: [TRADE],
            prefilledFromAccount,
            buy: {
                ...tradingInitialState.buy,
                transactionId: TRANSACTION_ID,
                tradingAccountKey: buyAccountKey,
            },
        },
    };
    const queryClient = mockTradingQueryClient({ buyCatalog: BUY_CATALOG });
    const { services } = createTestCompositionRoot<{ services: UseBuyDetailServices }, State>({
        preloadedState: { wallet },
        reducer: {
            router: routerReducer,
            modal: modalReducer,
            tradingFlow: tradingFlowReducer,
            wallet: combineReducers({
                accounts: (state: Account[] = accounts) => state,
                trading: tradingCommonReducer,
            }),
        },
        services: () => ({
            analytics: mockDesktopAnalytics(),
            suiteRouterHistory: mockSuiteRouterHistory(),
        }),
    });

    renderHookWithStoreProvider(useBuyDetail, {
        services,
        wrapper: ({ children }) => (
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        ),
    });

    return services.store;
};

describe(useBuyDetail.name, () => {
    beforeEach(() => {
        mockWatchTradeThunk.mockClear();
    });

    it('watches the trade with the account it was made with', () => {
        renderDetail({ buyAccountKey: FORM_ACCOUNT.key });

        expect(mockWatchTradeThunk).toHaveBeenCalledTimes(1);
        expect(mockWatchTradeThunk).toHaveBeenCalledWith({
            account: TRADE_ACCOUNT,
            trade: TRADE,
            refreshCount: 0,
        });
    });

    it('does not watch a trade whose account is not known', () => {
        renderDetail({ accounts: [FORM_ACCOUNT], buyAccountKey: FORM_ACCOUNT.key });

        expect(mockWatchTradeThunk).not.toHaveBeenCalled();
    });

    it('clears the prefilled account and keeps its asset once the buy account is set', () => {
        const store = renderDetail({
            buyAccountKey: FORM_ACCOUNT.key,
            prefilledFromAccount: { key: FORM_ACCOUNT.key, cryptoId: BITCOIN_CRYPTO_ID },
        });

        expect(selectTradingPrefilledFromAccount(store.getState())).toEqual({
            key: undefined,
            cryptoId: BITCOIN_CRYPTO_ID,
        });
    });

    it('keeps the prefilled account while no buy account is set', () => {
        const prefilledFromAccount = { key: FORM_ACCOUNT.key, cryptoId: BITCOIN_CRYPTO_ID };

        const store = renderDetail({ prefilledFromAccount });

        expect(selectTradingPrefilledFromAccount(store.getState())).toEqual(prefilledFromAccount);
    });
});
