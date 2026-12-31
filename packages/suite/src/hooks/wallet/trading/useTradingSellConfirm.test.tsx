import type { CryptoId, FiatCurrencyCode, SellFiatTrade } from 'invity-api';

import { modalReducer } from '@suite/modal';
import { type GotoThunkState, type SuiteRouterHistoryDep, routerReducer } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { type TradingFlowRootState, tradingFlowReducer } from '@suite/trading';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    type TradingRootState,
    type TradingTransactionSell,
    sellInitialState,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { useTradingSellConfirm } from './useTradingSellConfirm';

const mockRequestSellTradeThunk = jest.fn((args: unknown) => ({
    type: '@test/request-sell-trade',
    args,
}));

jest.mock('#src/actions/wallet/trading/sell/requestSellTradeThunk', () => ({
    requestSellTradeThunk: (args: unknown) => mockRequestSellTradeThunk(args),
}));

const ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const BITCOIN_CRYPTO_ID = 'bitcoin' as CryptoId;
const EURO_FIAT_CURRENCY = 'EUR' as FiatCurrencyCode;

const SELECTED_QUOTE: SellFiatTrade = {
    fiatStringAmount: '47.12',
    fiatCurrency: EURO_FIAT_CURRENCY,
    cryptoCurrency: BITCOIN_CRYPTO_ID,
    cryptoStringAmount: '0.004',
    quoteId: 'd369ba9e-7370-4a6e-87dc-aefd3851c735',
    exchange: 'cexdirect',
    paymentMethod: 'bankTransfer',
};

const QUOTES_REQUEST = {
    fiatCurrency: EURO_FIAT_CURRENCY,
    cryptoCurrency: BITCOIN_CRYPTO_ID,
    amountInCrypto: true,
};

type StateOverrides = {
    selectedQuote?: SellFiatTrade | undefined;
    quotesRequest?: typeof QUOTES_REQUEST | undefined;
    accountKey?: Account['key'] | undefined;
    accounts?: Account[];
    sentTrade?: TradingTransactionSell;
};

type State = GotoThunkState & TradingRootState & TradingFlowRootState & AccountsRootState;

const buildState = (overrides: StateOverrides = {}): Pick<State, 'wallet'> => {
    const selectedQuote = 'selectedQuote' in overrides ? overrides.selectedQuote : SELECTED_QUOTE;
    const quotesRequest = 'quotesRequest' in overrides ? overrides.quotesRequest : QUOTES_REQUEST;
    const accountKey = 'accountKey' in overrides ? overrides.accountKey : ACCOUNT.key;
    const accounts = overrides.accounts ?? [ACCOUNT];

    const overridesForSell = {
        selectedQuote,
        quotesRequest,
        tradingAccountKey: accountKey,
        transactionId: overrides.sentTrade?.key,
        isFromRedirect: !!overrides.sentTrade,
    };

    return {
        wallet: {
            accounts,
            trading: {
                ...tradingInitialState,
                trades: overrides.sentTrade ? [overrides.sentTrade] : [],
                sell: { ...sellInitialState, ...overridesForSell },
            },
        },
    };
};

const renderConfirm = (overrides?: StateOverrides) => {
    const state = buildState(overrides);

    const suiteRouterHistory = {
        ...mockSuiteRouterHistory(),
        navigate: jest.fn(),
        replace: jest.fn(),
    };
    const { services } = createTestCompositionRoot<WithServices<SuiteRouterHistoryDep>, State>({
        preloadedState: state,
        reducer: {
            router: routerReducer,
            modal: modalReducer,
            wallet: (wallet = state.wallet) => wallet,
            tradingFlow: tradingFlowReducer,
        },
        services: () => ({ suiteRouterHistory }),
    });
    const { result } = renderHookWithStoreProvider(() => useTradingSellConfirm(), { services });

    return { services, result, suiteRouterHistory };
};

describe('useTradingSellConfirm', () => {
    beforeEach(() => {
        mockRequestSellTradeThunk.mockClear();
    });

    describe('readiness guard', () => {
        it('does not redirect when the quotes request is present', () => {
            const { suiteRouterHistory } = renderConfirm();

            expect(suiteRouterHistory.navigate).not.toHaveBeenCalled();
        });

        it('redirects to the sell form when the quotes request is missing', () => {
            const { suiteRouterHistory } = renderConfirm({ quotesRequest: undefined });

            expect(suiteRouterHistory.navigate).toHaveBeenCalledWith({
                pathname: '/accounts/coinmarket/sell',
                hash: '',
            });
        });
    });

    it('opens the detail of a trade whose transaction was already sent', () => {
        const { suiteRouterHistory } = renderConfirm({
            sentTrade: {
                tradeType: 'sell',
                date: '2025-04-09',
                key: 'orderId',
                data: { ...SELECTED_QUOTE, orderId: 'orderId', status: 'PENDING', txid: 'txid' },
                sendAccountKey: ACCOUNT.key,
            },
        });

        expect(suiteRouterHistory.replace).toHaveBeenCalledWith({
            pathname: '/accounts/coinmarket/sell/detail',
            hash: '',
        });
    });

    describe('partner request', () => {
        it('requests the partner trade for the selected quote', async () => {
            const { result } = renderConfirm();

            await result.current.requestTrade();

            expect(mockRequestSellTradeThunk).toHaveBeenCalledWith({ quote: SELECTED_QUOTE });
        });

        it('is disabled without a selected quote', () => {
            const { result } = renderConfirm({ selectedQuote: undefined });

            expect(result.current.isRequestDisabled).toBe(true);
        });
    });
});
