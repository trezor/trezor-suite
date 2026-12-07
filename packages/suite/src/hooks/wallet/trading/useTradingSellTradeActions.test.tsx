import type { CryptoId, FiatCurrencyCode, SellFiatTrade } from 'invity-api';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { type DesktopApiDep } from '@suite/desktop-app-api';
import { mockGetHttpReceiverAddress } from '@suite/desktop-app-api/mocks';
import { type SuiteRouterHistoryDep } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { type QueryClientDep, QueryClientProvider } from '@suite-common/react-query';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    mockBankAccount,
    mockSellFiatTrade,
    mockTradingQueryClient,
} from '@suite-common/trading/mocks';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useTradingSellTradeActions } from './useTradingSellTradeActions';
import { type MockSuiteState } from '../../../../mocks/mockInitialAppState';

const mockLoadInitialDataThunk = jest.fn((args: unknown) =>
    Object.assign(() => Promise.resolve(), { type: '@trading/loadInitialData', args }),
);

jest.mock('@suite/intl', () => ({
    ...jest.requireActual('@suite/intl'),
    useTranslation: () => ({ translationString: (id: string) => id }),
}));

jest.mock('@suite/amount', () => ({
    useBitcoinAmountUnit: () => ({ isBtcSatsAmountUnit: false }),
}));

jest.mock('#src/hooks/wallet/trading/form/common/useTradingAssetDecimals', () => ({
    useTradingAssetDecimals: () => ({ getAssetDecimals: () => 8 }),
}));

const mockUseTradingFormAccount = jest.fn();
jest.mock('#src/hooks/wallet/trading/form/useTradingFormAccount', () => ({
    useTradingFormAccount: () => mockUseTradingFormAccount(),
}));

jest.mock('@suite-common/message-system', () => ({
    ...jest.requireActual('@suite-common/message-system'),
    selectIsFeatureEnabled: () => true,
}));

jest.mock('@suite/settings', () => ({
    ...jest.requireActual('@suite/settings'),
    selectHasExperimentalFeature: () => () => false,
}));

const mockBuildSellReturnUrl = jest.fn((..._args: unknown[]) =>
    Promise.resolve('https://return.url'),
);
jest.mock('#src/utils/wallet/trading/buildSellReturnUrl', () => ({
    buildSellReturnUrl: (...args: unknown[]) => mockBuildSellReturnUrl(...args),
}));

const mockRequestSellTradeThunk = jest.fn((args: unknown) =>
    Object.assign(() => ({ unwrap: () => Promise.resolve({ isRedirecting: false }) }), { args }),
);
jest.mock('#src/actions/wallet/trading/sell/requestSellTradeThunk', () => ({
    requestSellTradeThunk: (args: unknown) => mockRequestSellTradeThunk(args),
}));

const CONFIRMED_TRADE = mockSellFiatTrade({
    exchange: 'cexdirect',
    orderId: 'orderId',
    status: 'SEND_CRYPTO',
    destinationAddress: 'destinationAddress',
});

const mockConfirmTradeThunk = jest.fn((args: unknown) =>
    Object.assign(() => ({ unwrap: () => Promise.resolve(CONFIRMED_TRADE) }), { args }),
);
const mockSendTransactionThunk = jest.fn((args: unknown) =>
    Object.assign(() => ({ unwrap: () => Promise.resolve(true) }), { args }),
);

jest.mock('@suite-common/trading', () => {
    const actual = jest.requireActual('@suite-common/trading');

    return {
        ...actual,
        selectTradingIsSlip24SellAllowed: () => false,
        tradingThunks: {
            ...actual.tradingThunks,
            loadInitialDataThunk: (args: unknown) => mockLoadInitialDataThunk(args),
        },
        sellThunks: {
            ...actual.sellThunks,
            confirmTradeThunk: (args: unknown) => mockConfirmTradeThunk(args),
            sendTransactionThunk: (args: unknown) => mockSendTransactionThunk(args),
        },
    };
});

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

const BANK_ACCOUNT = mockBankAccount();

type StateOverrides = {
    selectedQuote?: SellFiatTrade;
    quotesRequest?: typeof QUOTES_REQUEST;
    accountKey?: AccountKey;
    accounts?: Account[];
};

const DEFAULTS: Required<StateOverrides> = {
    selectedQuote: SELECTED_QUOTE,
    quotesRequest: QUOTES_REQUEST,
    accountKey: ACCOUNT.key,
    accounts: [ACCOUNT],
};

const buildState = (overrides: StateOverrides = {}) => {
    const { selectedQuote, quotesRequest, accountKey, accounts } = {
        ...DEFAULTS,
        ...overrides,
    };

    return {
        wallet: {
            accounts,
            trading: {
                trades: [],
                sell: {
                    selectedQuote,
                    quotesRequest,
                    isLoading: false,
                    isFromRedirect: false,
                    transactionId: undefined,
                    tradingAccountKey: accountKey,
                },
                buy: { tradingAccountKey: undefined },
                exchange: { tradingAccountKey: undefined },
            },
        },
    };
};

type UseTradingSellTradeActionsServices = DesktopAnalyticsDep &
    DesktopApiDep<'getHttpReceiverAddress'> &
    SuiteRouterHistoryDep &
    QueryClientDep;

const renderActions = (overrides?: StateOverrides) => {
    const state = buildState(overrides);

    mockUseTradingFormAccount.mockReturnValue({
        tradingAccountKey: state.wallet.trading.sell.tradingAccountKey,
        account: state.wallet.accounts[0],
        cryptoId: BITCOIN_CRYPTO_ID,
    });

    const { services } = createTestCompositionRoot<
        { services: UseTradingSellTradeActionsServices },
        MockSuiteState
    >({
        preloadedState: state,
        services: () => ({
            analytics: mockDesktopAnalytics(),
            suiteRouterHistory: { ...mockSuiteRouterHistory(), navigate: jest.fn() },
            desktopApi: { getHttpReceiverAddress: mockGetHttpReceiverAddress() },
            queryClient: mockTradingQueryClient(),
        }),
    });
    const { result } = renderHookWithStoreProvider(() => useTradingSellTradeActions(), {
        services,
        wrapper: ({ children }) => (
            <QueryClientProvider client={services.queryClient}>{children}</QueryClientProvider>
        ),
    });

    const { getActions } = services.store;

    return { getActions, result };
};

describe('useTradingSellTradeActions', () => {
    beforeEach(() => {
        mockConfirmTradeThunk.mockClear();
        mockSendTransactionThunk.mockClear();
        mockBuildSellReturnUrl.mockClear();
        mockRequestSellTradeThunk.mockClear();
        mockUseTradingFormAccount.mockReset();
    });

    describe('mount is side-effect free', () => {
        it('does not dispatch anything on mount', () => {
            const { getActions } = renderActions();

            expect(getActions()).toHaveLength(0);
        });

        it('does not redirect nor initialize even when the quotes request is missing', () => {
            const { getActions } = renderActions({ quotesRequest: undefined });

            expect(getActions()).toHaveLength(0);
        });
    });

    describe('confirmTrade', () => {
        it('dispatches confirmTradeThunk with the resolved return url and active account', async () => {
            const { result } = renderActions();

            const confirmedTrade = await result.current.confirmTrade(BANK_ACCOUNT);

            expect(mockConfirmTradeThunk).toHaveBeenCalledWith(
                expect.objectContaining({
                    account: ACCOUNT,
                    bankAccount: BANK_ACCOUNT,
                    returnUrl: 'https://return.url',
                }),
            );
            expect(confirmedTrade).toBe(CONFIRMED_TRADE);
        });

        it('does nothing when the account is missing', async () => {
            const { result } = renderActions({ accountKey: undefined, accounts: [] });

            const confirmedTrade = await result.current.confirmTrade(BANK_ACCOUNT);

            expect(confirmedTrade).toBeUndefined();
            expect(mockConfirmTradeThunk).not.toHaveBeenCalled();
        });
    });

    describe('addBankAccount', () => {
        it('delegates to requestSellTradeThunk with the selected quote', async () => {
            const { result } = renderActions();

            await result.current.addBankAccount();

            expect(mockRequestSellTradeThunk).toHaveBeenCalledWith({ quote: SELECTED_QUOTE });
        });
    });

    describe('sendTransaction', () => {
        it('dispatches sendTransactionThunk without form values from the confirm screen', async () => {
            const { result } = renderActions();

            await result.current.sendTransaction();

            expect(mockSendTransactionThunk).toHaveBeenCalledTimes(1);
            const [args] = mockSendTransactionThunk.mock.calls[0] as [{ account: Account }];

            expect(args.account).toBe(ACCOUNT);
            expect(args).not.toHaveProperty('formValues');
        });

        it('returns false without dispatching when the account is missing', async () => {
            const { result } = renderActions({ accountKey: undefined, accounts: [] });

            const success = await result.current.sendTransaction();

            expect(success).toBe(false);
            expect(mockSendTransactionThunk).not.toHaveBeenCalled();
        });
    });
});
