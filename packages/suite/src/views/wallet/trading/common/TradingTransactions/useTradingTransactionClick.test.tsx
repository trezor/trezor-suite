import { type CryptoId } from 'invity-api';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { type SuiteRouterHistoryDep } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    type TradingTransaction,
    type TradingTransactionBuy,
    type TradingTransactionExchange,
    type TradingTransactionSell,
    tradingActions,
    tradingBuyActions,
    tradingExchangeActions,
    initialState as tradingInitialState,
    tradingSellActions,
} from '@suite-common/trading';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { useTradingTransactionClick } from './useTradingTransactionClick';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const BITCOIN = 'bitcoin' as CryptoId;

const btcAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('btcDescriptor'),
});

const buy: TradingTransactionBuy = {
    tradeType: 'buy',
    key: 'buy-key',
    date: '2026-01-01T00:00:00Z',
    data: { status: 'SUCCESS', orderId: 'buy-order' },
    selectedAccountKey: btcAccount.key,
    receiveAccountKey: btcAccount.key,
};

const exchange: TradingTransactionExchange = {
    tradeType: 'exchange',
    key: 'exchange-key',
    date: '2026-01-01T00:00:00Z',
    data: { status: 'SUCCESS', orderId: 'exchange-order' },
    sendAccountKey: btcAccount.key,
    receiveAccountKey: btcAccount.key,
};

const sell: TradingTransactionSell = {
    tradeType: 'sell',
    key: 'sell-key',
    date: '2026-01-01T00:00:00Z',
    data: { status: 'SUCCESS', orderId: 'sell-order' },
    sendAccountKey: btcAccount.key,
};

const submittedSell: TradingTransactionSell = {
    ...sell,
    data: {
        status: 'SUBMITTED',
        orderId: 'sell-order',
        amountInCrypto: true,
        fiatCurrency: 'EUR',
        cryptoCurrency: BITCOIN,
    },
};

const buildState = (): MockSuiteState => ({
    ...mockInitialAppState,
    wallet: {
        ...mockInitialAppState.wallet,
        accounts: [btcAccount],
        trading: {
            ...tradingInitialState,
            composedTransactionInfo: {
                selectedFee: 'custom',
                composed: { feePerByte: '999', fee: '12345' },
            },
        },
    },
});

const renderClickHandler = () => {
    const suiteRouterHistory = { ...mockSuiteRouterHistory(), navigate: jest.fn() };
    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep & SuiteRouterHistoryDep>,
        MockSuiteState
    >({
        preloadedState: buildState(),
        services: () => ({ analytics: mockDesktopAnalytics(), suiteRouterHistory }),
    });
    const { result } = renderHookWithStoreProvider(() => useTradingTransactionClick(), {
        services,
    });

    return {
        click: (trade: TradingTransaction) => result.current(trade),
        getActions: () =>
            services.store
                .getActions()
                .filter(
                    action =>
                        !action.type.startsWith('@router/') && !action.type.startsWith('router/'),
                ),
        navigate: suiteRouterHistory.navigate,
    };
};

describe('useTradingTransactionClick', () => {
    it('opens the buy detail', () => {
        const { click, getActions, navigate } = renderClickHandler();

        click(buy);

        expect(getActions()).toEqual([tradingBuyActions.saveTransactionId('buy-key')]);
        expect(navigate).toHaveBeenCalledWith({
            pathname: '/accounts/coinmarket/buy/detail',
            hash: '',
        });
    });

    it('opens the exchange detail', () => {
        const { click, getActions, navigate } = renderClickHandler();

        click(exchange);

        expect(getActions()).toEqual([tradingExchangeActions.saveTransactionId('exchange-key')]);
        expect(navigate).toHaveBeenCalledWith({
            pathname: '/accounts/coinmarket/exchange/detail',
            hash: '',
        });
    });

    it('opens the sell detail for a finished sell', () => {
        const { click, getActions, navigate } = renderClickHandler();

        click(sell);

        expect(getActions()).toEqual([tradingSellActions.saveTransactionId('sell-key')]);
        expect(navigate).toHaveBeenCalledWith({
            pathname: '/accounts/coinmarket/sell/detail',
            hash: '',
        });
    });

    it('resumes an interrupted sell with a default fee, not the one left in the slot', () => {
        const { click, getActions, navigate } = renderClickHandler();

        click(submittedSell);

        expect(getActions()).toEqual([
            tradingSellActions.saveTransactionId('sell-key'),
            tradingSellActions.saveQuoteRequest({
                amountInCrypto: true,
                fiatCurrency: 'EUR',
                cryptoCurrency: BITCOIN,
            }),
            tradingSellActions.setIsFromRedirect(true),
            tradingActions.saveComposedTransactionInfo({
                selectedFee: 'normal',
                composed: { feePerByte: '', fee: '' },
            }),
        ]);
        expect(navigate).toHaveBeenCalledWith({
            pathname: '/accounts/coinmarket/sell/confirm',
            hash: '',
        });
    });

    it.each([
        ['has no crypto currency', { cryptoCurrency: undefined }],
        ['is already sent', { txid: 'txid' }],
    ])('opens the sell detail when an interrupted sell %s', (_, data) => {
        const { click, getActions, navigate } = renderClickHandler();

        click({ ...submittedSell, data: { ...submittedSell.data, ...data } });

        expect(getActions()).toEqual([tradingSellActions.saveTransactionId('sell-key')]);
        expect(navigate).toHaveBeenCalledWith({
            pathname: '/accounts/coinmarket/sell/detail',
            hash: '',
        });
    });
});
