import type { CryptoId, FiatCurrencyCode } from 'invity-api';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { type DesktopApiDep } from '@suite/desktop-app-api';
import { mockGetHttpReceiverAddress } from '@suite/desktop-app-api/mocks';
import { modalReducer } from '@suite/modal';
import { type GotoThunkState, type SuiteRouterHistoryDep, routerReducer } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    type BuyQuote,
    type TradingFormsState,
    type TradingRootState,
    buyFormActions,
    getBuyTradeFromQuote,
    tradingFormsReducer,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { mockBuyQuote } from '@suite-common/trading/mocks';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useBuyConfirm } from './useBuyConfirm';
import {
    type TradingFlowRootState,
    tradingFlowReducer,
} from '../../../tradingFlow/tradingFlowReducer';

const mockConfirmTradeThunk = jest.fn((args: unknown) => {
    const thunk = () => ({ unwrap: () => Promise.resolve({ paymentId: 'payment-1' }) });

    return Object.assign(thunk, { args });
});

jest.mock('@suite-common/trading', () => {
    const actual = jest.requireActual('@suite-common/trading');

    return {
        ...actual,
        buyThunks: {
            ...actual.buyThunks,
            confirmTradeThunk: (args: unknown) => mockConfirmTradeThunk(args),
        },
    };
});

const ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const RECEIVE_ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const BITCOIN_CRYPTO_ID = 'bitcoin' as CryptoId;
const EURO_FIAT_CURRENCY = 'EUR' as FiatCurrencyCode;

const SELECTED_QUOTE = mockBuyQuote({
    fiatStringAmount: '47.12',
    fiatCurrency: EURO_FIAT_CURRENCY,
    receiveCurrency: BITCOIN_CRYPTO_ID,
    receiveStringAmount: '0.004705020432603938',
    rate: 10014.834297738,
    quoteId: 'd369ba9e-7370-4a6e-87dc-aefd3851c735',
    exchange: 'paybis',
    minFiat: 20.03,
    maxFiat: 2000.05,
    minCrypto: 0.002,
    maxCrypto: 0.19952,
    paymentMethod: 'creditCard',
    paymentId: 'payment-1',
});

type StateOverrides = {
    selectedQuote?: BuyQuote;
    receiveAddress?: string;
    extraField?: string;
    isLoading?: boolean;
    accountKey?: AccountKey;
    receiveAccountKey?: AccountKey;
    accounts?: Account[];
};

const DEFAULTS = {
    selectedQuote: SELECTED_QUOTE,
    receiveAddress: 'bc1qreceive',
    extraField: undefined,
    isLoading: false,
    accountKey: ACCOUNT.key,
    receiveAccountKey: undefined,
    accounts: [ACCOUNT],
} satisfies StateOverrides;

type State = GotoThunkState &
    TradingRootState &
    TradingFlowRootState &
    AccountsRootState & {
        tradingForms: TradingFormsState;
    };

const buildState = (overrides: StateOverrides = {}): Pick<State, 'wallet' | 'tradingForms'> => {
    const {
        selectedQuote,
        receiveAddress = '',
        extraField,
        isLoading,
        accountKey,
        receiveAccountKey,
        accounts,
    } = {
        ...DEFAULTS,
        ...overrides,
    };

    const tradingForms = tradingFormsReducer(
        undefined,
        selectedQuote
            ? buyFormActions.formSubmitted({
                  quote: selectedQuote,
                  receive: receiveAccountKey
                      ? { type: 'account', accountKey: receiveAccountKey, address: receiveAddress }
                      : { type: 'external', address: receiveAddress, extraField },
              })
            : buyFormActions.closed(),
    );

    return {
        tradingForms,
        wallet: {
            accounts,
            trading: {
                ...tradingInitialState,
                buy: {
                    ...tradingInitialState.buy,
                    receiveAddress: 'stale-address',
                    isLoading,
                    tradingAccountKey: accountKey,
                    receiveAccountKey: ACCOUNT.key,
                },
            },
        },
    };
};

type UseBuyConfirmServices = DesktopAnalyticsDep &
    DesktopApiDep<'getHttpReceiverAddress'> &
    SuiteRouterHistoryDep;

const renderConfirm = (overrides?: StateOverrides) => {
    const state = buildState(overrides);
    const suiteRouterHistory = { ...mockSuiteRouterHistory(), navigate: jest.fn() };
    const { services } = createTestCompositionRoot<{ services: UseBuyConfirmServices }, State>({
        preloadedState: state,
        reducer: {
            router: routerReducer,
            modal: modalReducer,
            wallet: (wallet = state.wallet) => wallet,
            tradingFlow: tradingFlowReducer,
            tradingForms: tradingFormsReducer,
        },
        services: () => ({
            analytics: mockDesktopAnalytics(),
            suiteRouterHistory,
            desktopApi: { getHttpReceiverAddress: mockGetHttpReceiverAddress() },
        }),
    });
    const { result } = renderHookWithStoreProvider(() => useBuyConfirm(), {
        services,
    });

    return { services, result, suiteRouterHistory };
};

describe('useBuyConfirm', () => {
    beforeEach(() => {
        mockConfirmTradeThunk.mockClear();
    });

    describe('isConfirmDisabled', () => {
        it('is false when quote, receive address and account are all present', () => {
            const { result } = renderConfirm();

            expect(result.current.isConfirmDisabled).toBe(false);
        });

        it('is true while loading', () => {
            const { result } = renderConfirm({ isLoading: true });

            expect(result.current.isConfirmDisabled).toBe(true);
        });

        it.each<[string, StateOverrides]>([
            ['the selected quote', { selectedQuote: undefined }],
            ['the receive address', { receiveAddress: undefined }],
            ['the active account', { accountKey: undefined, accounts: [] }],
        ])('is true when %s is missing', (_, overrides) => {
            const { result } = renderConfirm(overrides);

            expect(result.current.isConfirmDisabled).toBe(true);
        });
    });

    describe('readiness guard', () => {
        it('does not redirect when every requirement is satisfied', () => {
            const { suiteRouterHistory } = renderConfirm();

            expect(suiteRouterHistory.navigate).not.toHaveBeenCalled();
        });

        it('redirects to the buy form when a requirement is missing', () => {
            const { suiteRouterHistory } = renderConfirm({ selectedQuote: undefined });

            expect(suiteRouterHistory.navigate).toHaveBeenCalledWith({
                pathname: '/accounts/coinmarket/buy',
                hash: '',
            });
        });
    });

    describe('confirmTrade', () => {
        it('uses the form account for an external address with a destination tag', async () => {
            const { result } = renderConfirm({ extraField: '12345' });

            await result.current.confirmTrade();

            expect(mockConfirmTradeThunk).toHaveBeenCalledWith(
                expect.objectContaining({
                    selection: {
                        quote: getBuyTradeFromQuote(SELECTED_QUOTE),
                        receive: { type: 'external', address: 'bc1qreceive', extraField: '12345' },
                    },
                    account: ACCOUNT,
                    returnUrl: expect.any(String),
                }),
            );
        });

        it('does nothing when the receive address is missing', async () => {
            const { result } = renderConfirm({ receiveAddress: undefined });

            await result.current.confirmTrade();

            expect(mockConfirmTradeThunk).not.toHaveBeenCalled();
        });

        it('uses the receive account, not the form account, for the trade and return url', async () => {
            const { result } = renderConfirm({
                receiveAccountKey: RECEIVE_ACCOUNT.key,
                accounts: [ACCOUNT, RECEIVE_ACCOUNT],
            });

            await result.current.confirmTrade();

            expect(mockConfirmTradeThunk).toHaveBeenCalledWith(
                expect.objectContaining({
                    account: RECEIVE_ACCOUNT,
                    selection: {
                        quote: getBuyTradeFromQuote(SELECTED_QUOTE),
                        receive: {
                            type: 'account',
                            accountKey: RECEIVE_ACCOUNT.key,
                            address: 'bc1qreceive',
                        },
                    },
                    returnUrl: expect.stringContaining(
                        `detail/${RECEIVE_ACCOUNT.symbol}/${RECEIVE_ACCOUNT.accountType}/${RECEIVE_ACCOUNT.index}/`,
                    ),
                }),
            );
        });
    });
});
