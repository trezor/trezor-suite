import { type RouteProp } from '@react-navigation/native';
import { type Store } from '@reduxjs/toolkit';
import type { ExchangeTrade, ExchangeTradeQuoteRequest } from 'invity-api';

import { mockNetworksServices } from '@suite-common/networks/mocks';
import {
    type TradingBridgeSpeedFields,
    type TradingBridgeSpeedOption,
    tradeApi,
    withQuotesRequestBridgeSpeed,
} from '@suite-common/trading';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { type NativeAnalyticsDep, events } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { getTranslation } from '@suite-native/intl';
import { type TradingStackParamList, TradingStackRoutes } from '@suite-native/navigation';
import {
    act,
    renderWithStoreProvider,
    userEvent,
    waitFor,
    within,
} from '@suite-native/test-utils-store';
import {
    createPrecomposedTxFinal,
    exchangeQuotes,
    getBtcAccount,
    getEthAccount,
    mercuryoDexQuote,
    mercuryoFixedWorstQuote,
    oneInchFusionPlusWithEip712SignDataQuote,
} from '@suite-native/trading-fixtures';
import { type TradingRootState, tradingActions } from '@suite-native/trading-state';
import { FEE_SELECTOR_ROW_TEST_ID } from '@suite-native/transaction-management';
import {
    type GeneralPrecomposedLevels,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';

import {
    TradingExchangePreviewScreen,
    type TradingExchangePreviewScreenProps,
} from './TradingExchangePreviewScreen';
import { useDexExchangeTxSimulation } from '../hooks/exchange/useDexExchangeTxSimulation';
import { useExchangeIssue } from '../hooks/exchange/useExchangeIssue';
import {
    createTradingTestQueryClient,
    createTradingTestStore,
} from '../test-utils/tradingTestUtils';

type State = TradingRootState & AccountsRootState;

const HOW_TRADING_WORKS = getTranslation(
    'moduleTrading.tradingScreen.footer.howTradingWorksSheet.title',
);

let mockFocusHandlers = new Set<() => void>();

const btc1Account = getBtcAccount({ descriptor: asAccountDescriptor('btc1normal') });
const eth1Account = getEthAccount({ descriptor: asAccountDescriptor('eth1normal') });

// useDebounce adds a 300ms real setTimeout before calling the function. Mocking it to be
// immediate makes tests deterministic and avoids flaky failures in slow CI environments.
jest.mock('@trezor/react-utils', () => ({
    ...jest.requireActual('@trezor/react-utils'),
    useDebounce: () => (fn: () => unknown) => fn(),
}));

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useFocusEffect: (handler: () => void) => {
        mockFocusHandlers.add(handler);
        require('react').useEffect(handler, [handler]);
    },
    useNavigation: () => ({
        navigate: jest.fn(),
        setOptions: jest.fn(),
    }),
    useRoute: () =>
        ({
            params: {},
        }) as RouteProp<TradingStackParamList, TradingStackRoutes.TradingExchangePreview>,
}));

const mockConfirmTrade = jest.fn().mockResolvedValue(Promise.resolve());
const mockComposeTradingTransaction = jest.fn();
const mockSignAndSendTransaction = jest.fn();
const mockResolveConsent = jest.fn();
const mockAbortConfirmTrade = jest.fn();
let mockTxnErrorString: string | null = null;

jest.mock('../hooks/exchange/useExchangeFlow', () => ({
    useExchangeFlow: () => ({
        abortConfirmTrade: mockAbortConfirmTrade,
        confirmTrade: mockConfirmTrade,
        composeTradingTransaction: mockComposeTradingTransaction,
        signAndSendTransaction: mockSignAndSendTransaction,
        signDataAndConfirm: jest.fn(),
        isConsentRequested: false,
        resolveConsent: mockResolveConsent,
        get txnErrorString() {
            return mockTxnErrorString;
        },
    }),
}));

jest.mock('../hooks/exchange/useExchangeIssue', () => ({
    useExchangeIssue: jest.fn(),
}));
jest.mock('../hooks/exchange/useDexExchangeTxSimulation', () => ({
    useDexExchangeTxSimulation: jest.fn(),
}));

const mockUseExchangeIssue = jest.mocked(useExchangeIssue);
const mockUseDexExchangeTxSimulation = jest.mocked(useDexExchangeTxSimulation);
type SimulationResult = NonNullable<ReturnType<typeof useDexExchangeTxSimulation>['data']>;

const createSimulationResult = (): SimulationResult => ({
    method: 'ethereumSignTransaction',
    payload: {
        block: '123',
        chain: 'ethereum',
        needsDisclaimer: false,
        isChainSupported: true,
    },
});

const mockShowAlert = jest.fn();
jest.mock('@suite-native/alerts', () => ({
    useAlert: () => ({
        showAlert: mockShowAlert,
        hideAlert: jest.fn(),
    }),
}));

const mockCloseTradingFlow = jest.fn();

jest.mock('../hooks/general/useCloseTradingFlow', () => ({
    useCloseTradingFlow: () => mockCloseTradingFlow,
}));
const mockNavigate = jest.fn();

const createStore = (
    quote?: ExchangeTrade,
    feeLevels: GeneralPrecomposedLevels = {},
    quotesRequest?: ExchangeTradeQuoteRequest,
) =>
    createTradingTestStore({
        tradeType: 'exchange',
        overrides: {
            wallet: {
                trading: {
                    exchange: {
                        quotes: exchangeQuotes,
                        tradingAccountKey: eth1Account.key,
                        receiveAccountKey: btc1Account.key,
                        receiveAddress: btc1Account.addresses?.used[0]?.address,
                        selectedQuote: quote ?? mercuryoFixedWorstQuote,
                        quotesRequest,
                    },
                },
                send: {
                    precomposedTx: createPrecomposedTxFinal({
                        fee: '1000',
                        feePerByte: '10',
                        totalSpent: '100000',
                        bytes: 100,
                    }),
                    feeLevels,
                },
            },
        },
    });

const createNavigationProps = () =>
    ({
        navigate: mockNavigate,
    }) as unknown as TradingExchangePreviewScreenProps['navigation'];

const createRouteProps = (isApproved: boolean = false) =>
    ({ params: { isApproved } }) as TradingExchangePreviewScreenProps['route'];

describe('TradingExchangePreviewScreen', () => {
    let store: Store<State>;
    let consoleErrorSpy: jest.SpyInstance;
    let unmount: (() => void) | undefined;

    const renderTradingExchangePreviewScreen = async (
        isApproved: boolean = false,
        customStore?: Store<State>,
    ) => {
        const testStore = customStore ?? store;
        const reportMock = jest.fn();
        const services: NativeAnalyticsDep = {
            analytics: mockNativeAnalytics(reportMock),
        };
        jest.clearAllMocks();

        const result = await renderWithStoreProvider(
            <TradingExchangePreviewScreen
                navigation={createNavigationProps()}
                route={createRouteProps(isApproved)}
            />,
            {
                services: {
                    ...services,
                    store: testStore,
                    networks: mockNetworksServices(),
                    queryClient: createTradingTestQueryClient(),
                },
            },
        );

        ({ unmount } = result);

        return { result, reportMock };
    };

    beforeEach(() => {
        jest.clearAllMocks();
        mockFocusHandlers = new Set();
        mockTxnErrorString = null;
        mockUseExchangeIssue.mockReturnValue({
            isSimulationEnabled: false,
            isSimulationLoading: false,
            isSimulation: false,
            issue: null,
        });
        mockUseDexExchangeTxSimulation.mockReturnValue({
            isEnabled: false,
            isLoading: false,
            error: null,
            data: undefined,
        });

        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        store = createStore();
    });

    afterEach(async () => {
        consoleErrorSpy.mockRestore();
        if (unmount) {
            await unmount();
            unmount = undefined;
        }
    });

    it('should render continue button', async () => {
        const { result } = await renderTradingExchangePreviewScreen();

        expect(result.getByText(getTranslation('generic.buttons.continue'))).toBeOnTheScreen();
    });

    it('should render screen title correctly', async () => {
        const { result } = await renderTradingExchangePreviewScreen();

        expect(
            result.getByText(getTranslation('moduleTrading.tradingExchangeFlowScreen.screenTitle')),
        ).toBeOnTheScreen();
    });

    it('should render the swap review as the only step when not approved', async () => {
        const { result } = await renderTradingExchangePreviewScreen();

        expect(result.getByTestId('@step-cards/current')).toHaveTextContent(
            getTranslation('moduleTrading.tradingExchangeFlowScreen.swapStep.title'),
            { exact: false },
        );
        expect(result.queryByTestId('@step-cards/finished')).toBeNull();
        expect(result.queryByTestId('@step-cards/next')).toBeNull();
    });

    it('should render the swap as the last step with the approval as the finished step when approved', async () => {
        const { result } = await renderTradingExchangePreviewScreen(true);

        expect(
            result.getByText(
                getTranslation('moduleTrading.tradingExchangeFlowScreen.swapStep.title'),
            ),
        ).toBeOnTheScreen();
        expect(
            within(result.getByTestId('@step-cards/finished')).getByText(
                getTranslation('moduleTrading.tradingExchangeFlowScreen.approveStep.nextStepTitle'),
            ),
        ).toBeOnTheScreen();
        expect(result.getByTestId('@step-cards/current')).toHaveTextContent(
            getTranslation('stepCards.stepper', { stepNumber: 2, stepCount: 2 }),
            { exact: false },
        );
        expect(result.queryByTestId('@step-cards/next')).toBeNull();
        expect(result.getByText(getTranslation('generic.buttons.continue'))).toBeOnTheScreen();
    });

    it.each([
        ['needs_approval', 2],
        ['needs_increase', 2],
        ['needs_revoke', 3],
    ] as const)(
        'should render the swap as the last step for the stored %s flow',
        async (flowApprovalStatus, stepCount) => {
            store.dispatch(tradingActions.setExchangeFlowApprovalStatus(flowApprovalStatus));

            const { result } = await renderTradingExchangePreviewScreen(true);

            expect(result.getByTestId('@step-cards/current')).toHaveTextContent(
                getTranslation('stepCards.stepper', { stepNumber: stepCount, stepCount }),
                { exact: false },
            );
            expect(
                within(result.getByTestId('@step-cards/finished')).getByText(
                    getTranslation(
                        'moduleTrading.tradingExchangeFlowScreen.approveStep.nextStepTitle',
                    ),
                ),
            ).toBeOnTheScreen();
        },
    );

    it('should render the step cards for a stored flow status even without isApproved', async () => {
        store.dispatch(tradingActions.setExchangeFlowApprovalStatus('needs_approval'));

        const { result } = await renderTradingExchangePreviewScreen(false);

        expect(result.getByTestId('@step-cards/current')).toBeOnTheScreen();
    });

    it.each([false, true])(
        'should render the you pay and you get rows when isApproved is %s',
        async isApproved => {
            const { result } = await renderTradingExchangePreviewScreen(isApproved);

            expect(result.getByTestId('@trading/history/detail/info/pay')).toBeOnTheScreen();
            expect(result.getByTestId('@trading/history/detail/info/get')).toBeOnTheScreen();
        },
    );

    it.each([false, true])(
        'should render the provider footer outside of the step card when approved is %s',
        async isApproved => {
            const { result } = await renderTradingExchangePreviewScreen(isApproved);

            expect(result.getByText(HOW_TRADING_WORKS)).toBeOnTheScreen();
            expect(
                within(result.getByTestId('@step-cards/current')).queryByText(HOW_TRADING_WORKS),
            ).toBeNull();
        },
    );

    it('should render transaction details section', async () => {
        const {
            result: { getByText },
        } = await renderTradingExchangePreviewScreen();

        // 1st line of trade info is provider
        expect(getByText(getTranslation('moduleTrading.tradingScreen.provider'))).toBeOnTheScreen();
    });

    describe('Error Alert Functionality', () => {
        it('should show error alert when trade confirmation errors', async () => {
            mockConfirmTrade.mockRejectedValueOnce(new Error('Trade confirmation failed'));

            await renderTradingExchangePreviewScreen();

            await waitFor(
                () => {
                    expect(mockShowAlert).toHaveBeenCalledTimes(1);
                },
                { timeout: 30_000 },
            );
            expect(consoleErrorSpy).toHaveBeenCalledWith(
                'Failed to confirm trade',
                new Error('Trade confirmation failed'),
            );
        });

        it('should retry trade confirmation when retry button is pressed', async () => {
            mockConfirmTrade
                .mockRejectedValueOnce(new Error('Trade confirmation failed'))
                .mockResolvedValueOnce(true);

            const { reportMock } = await renderTradingExchangePreviewScreen();

            await waitFor(() => {
                expect(mockShowAlert).toHaveBeenCalled();
            });

            const retryFunction = mockShowAlert.mock.calls[0][0].onPressPrimaryButton;
            reportMock.mockClear();

            await retryFunction();

            expect(mockConfirmTrade).toHaveBeenCalledTimes(2);
            expect(reportMock).toHaveBeenCalledWith({
                type: events.tradingExchangeEvent.name,
                payload: expect.objectContaining({
                    step: 'transaction-preview',
                    action: 'retry',
                }),
            });
        });

        it('should navigate to top when cancel button is pressed', async () => {
            mockConfirmTrade.mockRejectedValueOnce(new Error('Trade confirmation failed'));

            const { reportMock } = await renderTradingExchangePreviewScreen();

            await waitFor(() => {
                expect(mockShowAlert).toHaveBeenCalled();
            });

            const cancelFunction = mockShowAlert.mock.calls[0][0].onPressSecondaryButton;
            reportMock.mockClear();

            cancelFunction();

            expect(mockCloseTradingFlow).toHaveBeenCalledTimes(1);
            expect(reportMock).toHaveBeenCalledWith({
                type: events.tradingExchangeEvent.name,
                payload: expect.objectContaining({
                    step: 'transaction-preview',
                    action: 'cancel',
                }),
            });
        });

        it('should not show error alert when trade confirmation succeeds', async () => {
            mockConfirmTrade.mockResolvedValue(true);

            await renderTradingExchangePreviewScreen();

            await new Promise(resolve => setTimeout(resolve, 100));

            expect(mockShowAlert).not.toHaveBeenCalled();
        });
    });

    it('should report to analytics on mount', async () => {
        const { reportMock } = await renderTradingExchangePreviewScreen();

        expect(reportMock).toHaveBeenCalledTimes(1);
        expect(reportMock).toHaveBeenCalledWith({
            type: events.tradingExchangeEvent.name,
            payload: expect.objectContaining({
                step: 'transaction-preview',
                action: 'visit',
            }),
        });
    });

    it('reports a validation risk as a high-risk issue', async () => {
        mockUseExchangeIssue.mockReturnValue({
            isSimulationEnabled: true,
            isSimulationLoading: false,
            isSimulation: true,
            issue: {
                type: 'high-risk',
                severity: 'critical',
                validation: {
                    riskLevel: 'Warning',
                    description: 'Risk detected',
                    features: [],
                },
            },
        });

        const { reportMock } = await renderTradingExchangePreviewScreen();

        expect(reportMock).toHaveBeenCalledWith({
            type: events.tradingExchangeIssueEvent.name,
            payload: {
                issue: 'high-risk',
                isSimulation: true,
            },
        });
    });

    it('reports a returned simulation failure as a slippage-too-low issue', async () => {
        mockUseExchangeIssue.mockReturnValue({
            isSimulationEnabled: true,
            isSimulationLoading: false,
            isSimulation: true,
            issue: {
                type: 'slippage-too-low',
                severity: 'warning',
            },
        });

        const { reportMock } = await renderTradingExchangePreviewScreen();

        expect(reportMock).toHaveBeenCalledWith({
            type: events.tradingExchangeIssueEvent.name,
            payload: {
                issue: 'slippage-too-low',
                isSimulation: true,
            },
        });
    });

    it.each([
        [0.15, 'price-impact-warning', false],
        [0.2, 'price-impact-critical', true],
    ] as const)(
        'reports deviation %s as %s with isSimulation=%s',
        async (deviation, issue, isSimulation) => {
            mockUseExchangeIssue.mockReturnValue({
                isSimulationEnabled: true,
                isSimulationLoading: false,
                isSimulation,
                issue: {
                    type: 'price-impact',
                    severity: deviation >= 0.2 ? 'critical' : 'warning',
                    deviation,
                },
            });
            mockUseDexExchangeTxSimulation.mockReturnValue({
                isEnabled: true,
                isLoading: false,
                error: null,
                data: isSimulation ? createSimulationResult() : undefined,
            });

            const { reportMock } = await renderTradingExchangePreviewScreen();

            expect(reportMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: events.tradingExchangeIssueEvent.name,
                    payload: expect.objectContaining({ issue, isSimulation }),
                }),
            );
        },
    );

    it('does not report an equivalent exchange issue twice', async () => {
        const firstIssue = {
            type: 'slippage-too-low' as const,
            severity: 'warning' as const,
        };
        mockUseExchangeIssue.mockReturnValue({
            isSimulationEnabled: true,
            isSimulationLoading: false,
            isSimulation: true,
            issue: firstIssue,
        });

        const { result, reportMock } = await renderTradingExchangePreviewScreen();
        const countIssueEvents = () =>
            reportMock.mock.calls.filter(
                ([event]) => event.type === events.tradingExchangeIssueEvent.name,
            ).length;

        expect(countIssueEvents()).toBe(1);

        await result.rerender(
            <TradingExchangePreviewScreen
                navigation={createNavigationProps()}
                route={createRouteProps()}
            />,
        );
        expect(countIssueEvents()).toBe(1);

        mockUseExchangeIssue.mockReturnValue({
            isSimulationEnabled: true,
            isSimulationLoading: false,
            isSimulation: true,
            issue: { ...firstIssue },
        });
        await result.rerender(
            <TradingExchangePreviewScreen
                navigation={createNavigationProps()}
                route={createRouteProps()}
            />,
        );

        expect(countIssueEvents()).toBe(1);
    });

    it('should abort confirm trade on unmount', async () => {
        const { result } = await renderTradingExchangePreviewScreen();

        expect(mockAbortConfirmTrade).not.toHaveBeenCalled();

        await result.unmount();
        unmount = undefined;

        expect(mockAbortConfirmTrade).toHaveBeenCalledTimes(1);
    });

    it('should clear trading state on unmount', async () => {
        const { result } = await renderTradingExchangePreviewScreen();

        expect(store.getState().wallet.trading.exchange.selectedQuote).toBeDefined();

        await result.unmount();
        unmount = undefined;

        expect(store.getState().wallet.trading.exchange.selectedQuote).toBeUndefined();
        expect(store.getState().wallet.trading.sell.selectedQuote).toBeUndefined();
    });

    it('should report to analytics on Continue press', async () => {
        const { result, reportMock } = await renderTradingExchangePreviewScreen();
        reportMock.mockClear();

        await userEvent.press(
            result.getByText(getTranslation('moduleTrading.tradingScreen.buttons.continue')),
        );

        expect(reportMock).toHaveBeenCalledTimes(1);
        expect(reportMock).toHaveBeenCalledWith({
            type: events.tradingExchangeEvent.name,
            payload: expect.objectContaining({
                step: 'transaction-preview',
                action: 'continue',
            }),
        });
    });

    it('should request and compose fresh trade data when returning from outputs review', async () => {
        mockConfirmTrade.mockResolvedValue(true);
        const { result } = await renderTradingExchangePreviewScreen();

        await waitFor(() => {
            expect(mockConfirmTrade).toHaveBeenCalledTimes(1);
            expect(mockComposeTradingTransaction).toHaveBeenCalledTimes(1);
        });

        await userEvent.press(
            result.getByText(getTranslation('moduleTrading.tradingScreen.buttons.continue')),
        );

        await act(async () => {
            mockFocusHandlers.forEach(handler => handler());
            await Promise.resolve();
        });

        await waitFor(() => {
            expect(mockConfirmTrade).toHaveBeenCalledTimes(2);
            expect(mockComposeTradingTransaction).toHaveBeenCalledTimes(2);
        });
    });

    describe('Approval Required Redirect', () => {
        it('redirects to TradingExchangeApproval when selectedQuote.status is APPROVAL_REQ', async () => {
            const approvalReqQuote: ExchangeTrade = {
                ...mercuryoFixedWorstQuote,
                status: 'APPROVAL_REQ',
            };
            const testStore = createStore(approvalReqQuote);

            await renderTradingExchangePreviewScreen(false, testStore);

            await waitFor(() => {
                expect(mockNavigate).toHaveBeenCalledTimes(1);
            });
            expect(mockNavigate).toHaveBeenCalledWith(
                TradingStackRoutes.TradingExchangeApproval,
                {},
            );
        });
    });

    describe('Error String Fallback Logic', () => {
        it('should leave a fee error to the accessible fee selector', async () => {
            mockTxnErrorString = 'Transaction error occurred';

            const testStore = createStore(mercuryoFixedWorstQuote, {
                normal: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
            });
            const { result } = await renderTradingExchangePreviewScreen(false, testStore);

            expect(result.queryByText('Transaction error occurred')).toBeNull();
            expect(result.getByTestId(FEE_SELECTOR_ROW_TEST_ID)).toBeOnTheScreen();
            expect(
                within(
                    result.getByTestId('@transactionManagement/fee-unavailable-alert'),
                ).getByText(
                    getTranslation(
                        'transactionManagement.precomposedTransaction.errors.amountNotEnoughCurrencyFee',
                        { networkDisplaySymbol: 'ETH' },
                    ),
                ),
            ).toBeOnTheScreen();
        });

        it('should fall back to quote.error when txnErrorString is null', async () => {
            mockTxnErrorString = null;

            const quoteWithError = {
                ...mercuryoFixedWorstQuote,
                error: 'Quote error message',
            };

            const testStore = createStore(quoteWithError);
            const { result } = await renderTradingExchangePreviewScreen(false, testStore);

            expect(result.getByText('Quote error message')).toBeOnTheScreen();
        });

        it('should not show error when both txnErrorString and quote.error are null', async () => {
            mockTxnErrorString = null;

            const quoteWithoutError = {
                ...mercuryoFixedWorstQuote,
                error: undefined,
            };

            const testStore = createStore(quoteWithoutError);
            const { result } = await renderTradingExchangePreviewScreen(false, testStore);

            expect(result.queryByText('Transaction error occurred')).toBeNull();
            expect(result.queryByText('Quote error message')).toBeNull();
        });

        it('should prioritize txnErrorString over quote.error', async () => {
            mockTxnErrorString = 'Transaction error takes priority';

            const quoteWithError = {
                ...mercuryoFixedWorstQuote,
                error: 'Quote error message',
            };

            const testStore = createStore(quoteWithError);
            const { result } = await renderTradingExchangePreviewScreen(false, testStore);

            expect(result.getByText('Transaction error takes priority')).toBeOnTheScreen();
            expect(result.queryByText('Quote error message')).toBeNull();
        });

        it('should not show errors for quote with SIGN_DATA status and EIP-712 data', async () => {
            mockTxnErrorString = 'Transaction error occurred';

            const quoteWithEip712SignData = {
                ...oneInchFusionPlusWithEip712SignDataQuote,
                error: 'Quote error message',
            };

            const testStore = createStore(quoteWithEip712SignData);
            const { result } = await renderTradingExchangePreviewScreen(false, testStore);

            expect(result.queryByText('Transaction error occurred')).toBeNull();
            expect(result.queryByText('Quote error message')).toBeNull();
        });

        it('should show errors for quote with SIGN_DATA status and non-EIP-712 data', async () => {
            mockTxnErrorString = 'Transaction error occurred';

            const quoteWithNonEip712SignData = {
                ...mercuryoFixedWorstQuote,
                error: 'Quote error message',
                status: 'SIGN_DATA' as const,
                signData: {
                    type: 'slip24',
                    data: {},
                } as any,
            };

            const testStore = createStore(quoteWithNonEip712SignData);
            const { result } = await renderTradingExchangePreviewScreen(false, testStore);

            expect(result.getByText('Transaction error occurred')).toBeOnTheScreen();
            expect(result.queryByText('Quote error message')).toBeNull();
        });
    });

    it('should preserve quote slippage when confirming a DEX quote', async () => {
        const testStore = createStore({ ...mercuryoDexQuote, swapSlippage: '0.5' });

        await renderTradingExchangePreviewScreen(false, testStore);

        await waitFor(() => {
            expect(mockConfirmTrade).toHaveBeenCalledTimes(1);
        });

        expect(mockConfirmTrade).toHaveBeenCalledWith(
            expect.objectContaining({
                trade: expect.objectContaining({
                    swapSlippage: '0.5',
                }),
            }),
        );
    });

    it('should confirm the trade again with user-confirmed slippage', async () => {
        const testStore = createStore(mercuryoDexQuote);
        const { result } = await renderTradingExchangePreviewScreen(false, testStore);

        await waitFor(() => {
            expect(mockConfirmTrade).toHaveBeenCalledTimes(1);
        });

        await userEvent.press(result.getByText('3%'));
        await userEvent.press(result.getByText(getTranslation('generic.buttons.confirm')));

        await waitFor(() => {
            expect(mockConfirmTrade).toHaveBeenCalledTimes(2);
        });
        expect(mockConfirmTrade).toHaveBeenLastCalledWith(
            expect.objectContaining({
                trade: expect.objectContaining({
                    swapSlippage: '3',
                }),
            }),
        );
    });

    it('should render the slippage picker skeleton while the trade is being confirmed', async () => {
        let resolveConfirmTrade: (success: boolean) => void = () => {};
        mockConfirmTrade.mockReturnValueOnce(
            new Promise<boolean>(resolve => {
                resolveConfirmTrade = resolve;
            }),
        );
        const testStore = createStore({ ...mercuryoDexQuote, swapSlippage: '0.5' });
        const { result } = await renderTradingExchangePreviewScreen(false, testStore);
        const slippagePicker = () =>
            within(result.getByTestId('@trading/exchange/slippage-picker'));
        const loadingLabel = getTranslation('tradingAtoms.quotesLoadingLabel');

        expect(slippagePicker().getByLabelText(loadingLabel)).toBeOnTheScreen();

        await act(() => {
            resolveConfirmTrade(false);
        });

        expect(slippagePicker().queryByLabelText(loadingLabel)).toBeNull();
        expect(slippagePicker().getByText('0.5%')).toBeOnTheScreen();
    });

    it('should hide the slippage picker skeleton when the trade confirmation fails', async () => {
        mockConfirmTrade.mockRejectedValueOnce(new Error('Confirmation failed'));
        const testStore = createStore({ ...mercuryoDexQuote, swapSlippage: '0.5' });
        const { result } = await renderTradingExchangePreviewScreen(false, testStore);

        await waitFor(() => {
            expect(mockShowAlert).toHaveBeenCalled();
        });
        expect(
            within(result.getByTestId('@trading/exchange/slippage-picker')).getByText('0.5%'),
        ).toBeOnTheScreen();
    });

    describe('switching the bridge speed', () => {
        const bridgeSpeeds: TradingBridgeSpeedOption[] = [
            { speed: 'fast', feePercent: 0.01, forwardFee: '0.2' },
            { speed: 'standard', feePercent: 0, forwardFee: '0.1' },
        ];
        const standardQuote: ExchangeTrade & TradingBridgeSpeedFields = {
            ...mercuryoDexQuote,
            swapSlippage: '0.5',
            bridgeSpeed: 'standard',
            bridgeSpeeds,
        };
        const createFastQuote = (): ExchangeTrade & TradingBridgeSpeedFields => ({
            ...standardQuote,
            bridgeSpeed: 'fast',
        });
        const quotesRequest = withQuotesRequestBridgeSpeed({
            request: {
                send: standardQuote.send!,
                receive: standardQuote.receive!,
                sendStringAmount: standardQuote.sendStringAmount!,
                dex: 'enable',
            },
            bridgeSpeed: 'standard',
        });
        const loadingLabel = getTranslation('tradingAtoms.quotesLoadingLabel');

        const renderAndSwitchToFast = async (quotesResult: Promise<ExchangeTrade[]>) => {
            jest.spyOn(tradeApi, 'getExchangeQuotes').mockReturnValue(quotesResult);
            const { result } = await renderTradingExchangePreviewScreen(
                false,
                createStore(standardQuote, {}, quotesRequest),
            );

            await waitFor(() => {
                expect(mockConfirmTrade).toHaveBeenCalledTimes(1);
            });
            await userEvent.press(result.getByTestId('@trading/exchange/bridge-speed-option-fast'));

            return {
                ...result,
                bridgeSpeedPicker: () =>
                    within(result.getByTestId('@trading/exchange/bridge-speed-picker')),
                slippagePicker: () =>
                    within(result.getByTestId('@trading/exchange/slippage-picker')),
            };
        };

        afterEach(() => {
            jest.restoreAllMocks();
        });

        it('should lock both pickers until the refreshed quote is confirmed', async () => {
            let resolveQuotes: (quotes: ExchangeTrade[]) => void = () => {};
            const { bridgeSpeedPicker, slippagePicker } = await renderAndSwitchToFast(
                new Promise(resolve => {
                    resolveQuotes = resolve;
                }),
            );

            expect(bridgeSpeedPicker().getByLabelText(loadingLabel)).toBeOnTheScreen();
            expect(slippagePicker().getByLabelText(loadingLabel)).toBeOnTheScreen();

            await act(() => {
                resolveQuotes([createFastQuote()]);
            });

            expect(mockConfirmTrade).toHaveBeenCalledTimes(2);
            expect(mockConfirmTrade).toHaveBeenLastCalledWith(
                expect.objectContaining({
                    trade: expect.objectContaining({ bridgeSpeed: 'fast' }),
                }),
            );
            expect(bridgeSpeedPicker().getByText('Fast')).toBeOnTheScreen();
            expect(slippagePicker().queryByLabelText(loadingLabel)).toBeNull();
        });

        it('should keep both pickers locked until the transaction is composed', async () => {
            let resolveCompose: () => void = () => {};
            // the first confirmation runs on focus, the second one after the speed change
            mockConfirmTrade.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
            mockComposeTradingTransaction.mockReturnValueOnce(
                new Promise<void>(resolve => {
                    resolveCompose = resolve;
                }),
            );
            const { bridgeSpeedPicker, slippagePicker } = await renderAndSwitchToFast(
                Promise.resolve([createFastQuote()]),
            );

            await waitFor(() => {
                expect(mockComposeTradingTransaction).toHaveBeenCalledTimes(1);
            });
            expect(bridgeSpeedPicker().getByLabelText(loadingLabel)).toBeOnTheScreen();
            expect(slippagePicker().getByLabelText(loadingLabel)).toBeOnTheScreen();

            await act(() => {
                resolveCompose();
            });

            expect(bridgeSpeedPicker().getByText('Fast')).toBeOnTheScreen();
            expect(slippagePicker().queryByLabelText(loadingLabel)).toBeNull();
        });

        it('should keep the previous speed without confirming when the refresh fails', async () => {
            const { bridgeSpeedPicker, slippagePicker } = await renderAndSwitchToFast(
                Promise.resolve([]),
            );

            await waitFor(() => {
                expect(bridgeSpeedPicker().getByText('Standard')).toBeOnTheScreen();
            });
            expect(mockConfirmTrade).toHaveBeenCalledTimes(1);
            expect(slippagePicker().queryByLabelText(loadingLabel)).toBeNull();
        });
    });
});
