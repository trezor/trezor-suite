import { type UnknownAction } from '@reduxjs/toolkit';
import { type CryptoId, type ExchangeProviderInfo, type ExchangeTrade } from 'invity-api';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { gotoThunk } from '@suite/router';
import { QueryClientProvider } from '@suite-common/react-query';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    testMocks,
    waitFor,
} from '@suite-common/test-utils';
import {
    type TradingExchangeAllowance,
    type TradingExchangeFormProps,
    initialState,
    tradingExchangeActions,
    tradingExchangeReducer,
} from '@suite-common/trading';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useTradingExchangeAllowanceFlow } from './useTradingExchangeAllowanceFlow';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const USDT_CONTRACT = '0xdac17f958d2ee523a2206206994597c13d831ec7';
const USDT_ACCOUNT_CONTRACT = '0xdAC17F958D2ee523a2206206994597C13D831ec7';

const ACCOUNT = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    tokens: [
        {
            standard: 'ERC20',
            contract: USDT_ACCOUNT_CONTRACT,
            symbol: 'usdt',
            decimals: 6,
            balance: '100',
        },
    ],
});

const mockRevokeApproval = mock((_quote: ExchangeTrade) => Promise.resolve(true));
const mockConfirmApproval = mock((_params: unknown) => Promise.resolve(undefined));

jest.mock('#src/hooks/wallet/trading/form/exchange/useExchangeApproval', () => ({
    useExchangeApproval: () => ({
        confirmApproval: mockConfirmApproval,
        revokeApproval: mockRevokeApproval,
    }),
}));

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    selectTradingSendAccount: () => ACCOUNT,
}));

jest.mock('@suite/router', () => ({
    ...jest.requireActual('@suite/router'),
    gotoThunk: jest.fn(() => ({ type: 'test/goto' })),
}));

const PROVIDER: ExchangeProviderInfo = {
    name: 'test-dex',
    companyName: 'Test DEX',
    logo: 'test-dex.svg',
    isActive: true,
    isFixedRate: false,
    isDex: true,
    buyTickers: [],
    sellTickers: [],
    addressFormats: {},
    supportUrl: '',
    kycPolicyType: 'noKYC',
};

const APPROVED_QUOTE: ExchangeTrade = {
    exchange: PROVIDER.name,
    status: 'CONFIRM',
    isDex: true,
    send: `ethereum--${USDT_CONTRACT}` as CryptoId,
    sendStringAmount: '100',
    preapprovedStringAmount: '50',
    receiveAddress: '0xreceive',
};

const BORROWED_REVOKE_QUOTE: ExchangeTrade = {
    ...APPROVED_QUOTE,
    status: 'APPROVAL_REQ',
    approvalType: 'ZERO',
};

const SPENDER = '0x1111111254eeb25477b68fb85ed929f73a960582';
const REVOKE_TXID = 'revoke-txid';

const KNOWN_SPENDER_QUOTE: ExchangeTrade = {
    ...BORROWED_REVOKE_QUOTE,
    dexTx: {
        from: ACCOUNT.descriptor,
        to: USDT_CONTRACT,
        value: '0',
        data: `0x095ea7b3${SPENDER.slice(2).padStart(64, '0')}${'0'.repeat(64)}`,
    },
};

const UNREADABLE_ALLOWANCE: TradingExchangeAllowance = {
    accountKey: ACCOUNT.key,
    tokenContractAddress: USDT_CONTRACT,
    spender: SPENDER,
    requestId: 'allowance-read',
    confirmedTxCount: ACCOUNT.history.total,
    status: 'error',
    amount: undefined,
    errorMessage: 'Not supported',
};

type RenderAllowanceFlowParams = {
    selectedQuote?: ExchangeTrade;
    allowance?: TradingExchangeAllowance;
    transactions?: WalletAccountTransaction[];
};

const renderAllowanceFlow = ({
    selectedQuote = APPROVED_QUOTE,
    allowance,
    transactions = [],
}: RenderAllowanceFlowParams = {}) => {
    const analytics = mockDesktopAnalytics();
    const preloadedState: MockSuiteState = {
        ...mockInitialAppState,
        wallet: {
            ...mockInitialAppState.wallet,
            transactions: {
                ...mockInitialAppState.wallet.transactions,
                transactions: { [ACCOUNT.key]: transactions },
            },
            trading: {
                ...initialState,
                exchange: {
                    ...initialState.exchange,
                    selectedQuote,
                    allowance,
                    formValues: { selectedFee: 'normal' } as TradingExchangeFormProps,
                },
            },
        },
    };
    const { services } = createTestCompositionRoot<
        { services: DesktopAnalyticsDep },
        MockSuiteState
    >({
        reducer: (state: MockSuiteState = preloadedState, action: UnknownAction) => ({
            ...state,
            wallet: {
                ...state.wallet,
                trading: {
                    ...state.wallet.trading,
                    exchange: tradingExchangeReducer(state.wallet.trading.exchange, action),
                },
            },
        }),
        preloadedState,
        services: () => ({ analytics }),
    });

    mockRevokeApproval.mockImplementation(() => {
        services.store.dispatch(tradingExchangeActions.saveSelectedQuote(BORROWED_REVOKE_QUOTE));

        return Promise.resolve(true);
    });

    const queryClient = mockTradingQueryClient({
        exchangeCatalog: {
            providerInfos: { [PROVIDER.name]: PROVIDER },
            buyCryptoIds: new Set(),
            sellCryptoIds: new Set(),
        },
    });

    return {
        ...renderHookWithStoreProvider(() => useTradingExchangeAllowanceFlow(), {
            services,
            wrapper: ({ children }) => (
                <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
            ),
        }),
        analytics,
        services,
    };
};

const renderRevokedAllowanceFlow = async (allowance: TradingExchangeAllowance) => {
    const rendered = renderAllowanceFlow({
        selectedQuote: KNOWN_SPENDER_QUOTE,
        allowance,
        transactions: [testMocks.getWalletTransaction({ txid: REVOKE_TXID })],
    });

    act(() => {
        rendered.result.current.onRevokeSent(REVOKE_TXID);
    });
    await waitFor(() => expect(rendered.result.current.hasRevoked).toBe(true));

    return rendered;
};

describe('useTradingExchangeAllowanceFlow', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('identifies the token by the contract address the account stores', () => {
        const { result } = renderAllowanceFlow();

        expect(result.current.token?.contractAddress).toBe(USDT_ACCOUNT_CONTRACT);
    });

    it('borrows a revoke quote from the provider to learn the spender', async () => {
        const { result } = renderAllowanceFlow();

        expect(result.current.spender).toBeUndefined();
        await waitFor(() => expect(mockRevokeApproval).toHaveBeenCalledWith(APPROVED_QUOTE));
        expect(mockRevokeApproval).toHaveBeenCalledTimes(1);
        expect(gotoThunk).not.toHaveBeenCalled();
    });

    it('returns to the form when the provider does not hand over the revoke quote', async () => {
        mockRevokeApproval.mockResolvedValueOnce(false);

        renderAllowanceFlow();

        await waitFor(() =>
            expect(gotoThunk).toHaveBeenCalledWith({
                routeName: 'wallet-trading-exchange',
                preserveParams: true,
            }),
        );
    });

    it('reports the revoke fee level in place of the swap form fee level', () => {
        const { result, analytics } = renderAllowanceFlow();

        result.current.reportAction('continue', 'high');
        result.current.reportAction('swap');

        expect(analytics.report).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({ payload: expect.objectContaining({ selectedFee: 'high' }) }),
        );
        expect(analytics.report).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({
                payload: expect.objectContaining({ selectedFee: 'normal' }),
            }),
        );
    });

    it('hands the borrowed quote back to the provider on leave', async () => {
        const { unmount } = renderAllowanceFlow();
        await waitFor(() => expect(mockRevokeApproval).toHaveBeenCalled());

        unmount();

        expect(mockConfirmApproval).toHaveBeenCalledWith({
            trade: { ...APPROVED_QUOTE, approvalType: undefined },
            receiveAddress: APPROVED_QUOTE.receiveAddress,
        });
    });

    it('shows the allowance the provider reports while the chain cannot be read', () => {
        const { result } = renderAllowanceFlow({
            selectedQuote: KNOWN_SPENDER_QUOTE,
            allowance: UNREADABLE_ALLOWANCE,
        });

        expect(result.current.currentAllowance).toEqual({ amount: '50', source: 'provider' });
    });

    it('shows no allowance after a confirmed revoke when the chain cannot be read', async () => {
        const { result } = await renderRevokedAllowanceFlow(UNREADABLE_ALLOWANCE);

        expect(result.current.currentAllowance).toEqual({ amount: '0', source: 'provider' });
    });

    it('starts the swap with a new approval after a confirmed revoke when the chain cannot be read', async () => {
        const { result, services } = await renderRevokedAllowanceFlow(UNREADABLE_ALLOWANCE);

        await act(() => result.current.continueSwap());

        expect(services.store.getState().wallet.trading.exchange.approvalFlow?.steps).toEqual([
            'approve',
            'swap',
        ]);
    });

    it('keeps the allowance read from the chain after a confirmed revoke', async () => {
        const { result } = await renderRevokedAllowanceFlow({
            ...UNREADABLE_ALLOWANCE,
            status: 'loaded',
            amount: '50',
        });

        expect(result.current.currentAllowance).toEqual({ amount: '50', source: 'chain' });
    });
});
