import { type NavigationAction, type RouteProp } from '@react-navigation/native';
import { type Store } from '@reduxjs/toolkit';

import { mockNetworksServices } from '@suite-common/networks/mocks';
import { selectTradingExchangeSelectedQuote, tradingExchangeActions } from '@suite-common/trading';
import { events } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { getTranslation } from '@suite-native/intl';
import {
    type TradingStackParamList,
    TradingStackRoutes,
    useOnNavigationRemove,
} from '@suite-native/navigation';
import { eth1NormalAccount, mercuryoFixedWorstQuote } from '@suite-native/trading-fixtures';
import { type TradingRootState } from '@suite-native/trading-state';
import { FEE_SELECTOR_ROW_TEST_ID } from '@suite-native/transaction-management';

import { TradingExchangeRevokeScreen } from './TradingExchangeRevokeScreen';
import { REVOKE_CONTINUE_BUTTON_TEST_ID } from '../components/exchange/Approval/ApprovalButton';
import { type useEvmApprovalFees } from '../hooks/exchange/Approval/useEvmApprovalFees';
import { createTradingTestStore, renderWithTradingProvider } from '../test-utils/tradingTestUtils';

type State = TradingRootState;

const mockShowSheet = jest.fn();
const mockHideSheet = jest.fn();
const mockConfirmApproval = jest.fn().mockResolvedValue({});

jest.mock('@suite-native/navigation', () => ({
    ...jest.requireActual('@suite-native/navigation'),
    useOnNavigationRemove: jest.fn(),
}));

const mockedUseOnNavigationRemove = jest.mocked(useOnNavigationRemove);

const triggerRemovalAttempt = (action: NavigationAction = { type: 'GO_BACK' }) => {
    const params = mockedUseOnNavigationRemove.mock.calls.at(-1)?.[0];

    params?.onRemoveAttempt?.(action);
};

jest.mock('../hooks/exchange/Approval/useApprovalFlow', () => ({
    useApprovalFlow: () => ({
        quote: undefined,
        isReady: true,
        isConfirming: false,
        error: null,
        confirmApproval: mockConfirmApproval,
    }),
}));

let mockEvmApprovalFees: Pick<
    ReturnType<typeof useEvmApprovalFees>,
    'fee' | 'isLoading' | 'error' | 'isFeeUnavailable'
>;

jest.mock('../hooks/exchange/Approval/useEvmApprovalFees', () => ({
    useEvmApprovalFees: () => ({ ...mockEvmApprovalFees, composeFees: jest.fn() }),
}));

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useRoute: () =>
        ({
            key: TradingStackRoutes.TradingExchangeRevoke,
            name: TradingStackRoutes.TradingExchangeRevoke,
            params: {},
        }) as RouteProp<TradingStackParamList, TradingStackRoutes.TradingExchangeRevoke>,
    useNavigation: () => ({
        setOptions: jest.fn(),
    }),
}));

jest.mock('@suite-native/atoms', () => ({
    ...jest.requireActual('@suite-native/atoms'),
    useBottomSheetControls: () => ({
        isSheetVisible: false,
        showSheet: mockShowSheet,
        hideSheet: mockHideSheet,
    }),
}));

const mockAnalyticsReport = jest.fn();
const testQuote = mercuryoFixedWorstQuote;

describe('TradingExchangeRevokeScreen', () => {
    let store: Store<State>;
    let unmount: (() => void) | undefined;

    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const renderScreen = async (params: Record<string, unknown> = {}) => {
        const result = await renderWithTradingProvider(
            <TradingExchangeRevokeScreen route={{ params } as any} navigation={{} as any} />,
            {
                services: {
                    analytics: mockNativeAnalytics(mockAnalyticsReport),
                    store,
                    networks: mockNetworksServices(),
                },
                tradeType: 'exchange',
            },
        );

        ({ unmount } = result);

        return result;
    };

    beforeEach(() => {
        jest.clearAllMocks();
        mockEvmApprovalFees = {
            fee: '100000',
            isLoading: false,
            error: null,
            isFeeUnavailable: false,
        };

        store = createTradingTestStore({ tradeType: 'exchange' });
        store.dispatch(tradingExchangeActions.saveSelectedQuote(testQuote));
        store.dispatch(tradingExchangeActions.setTradingAccountKey(eth1NormalAccount.key));
    });

    afterEach(async () => {
        if (unmount) {
            await unmount();
            unmount = undefined;
        }
    });

    it('should confirm revoke with ZERO approval type', async () => {
        await renderScreen();

        expect(mockConfirmApproval).toHaveBeenCalledTimes(1);
        expect(mockConfirmApproval).toHaveBeenCalledWith(
            expect.objectContaining({ approvalType: 'ZERO' }),
        );
    });

    it('should render a standalone revoke as a single step', async () => {
        const { getByTestId, queryByTestId, queryByText } = await renderScreen();

        expect(getByTestId('@step-cards/current')).toHaveTextContent(
            getTranslation('moduleTrading.tradingExchangeFlowScreen.revokeStep.title') +
                getTranslation('moduleTrading.tradingExchangeFlowScreen.revokeStep.description', {
                    symbol: 'USDC',
                }),
            { exact: false },
        );
        expect(getByTestId('ExchangeApproval/LimitRevoke')).toBeOnTheScreen();
        expect(getByTestId(FEE_SELECTOR_ROW_TEST_ID)).toBeOnTheScreen();
        expect(queryByTestId('@step-cards/finished')).toBeNull();
        expect(queryByTestId('@step-cards/next')).toBeNull();
        expect(queryByText('ETH Account #1')).toBeNull();
        expect(errorSpy).not.toHaveBeenCalled();
    });

    it('should render continue button', async () => {
        const { getByText } = await renderScreen();

        expect(getByText(getTranslation('generic.buttons.continue'))).toBeOnTheScreen();
    });

    it('should disable the continue button without a loader when the fee is unavailable', async () => {
        mockEvmApprovalFees = {
            fee: undefined,
            isLoading: false,
            error: null,
            isFeeUnavailable: true,
        };

        const { getByText, queryByTestId } = await renderScreen();

        expect(getByText(getTranslation('generic.buttons.continue'))).toBeDisabled();
        expect(queryByTestId(`${REVOKE_CONTINUE_BUTTON_TEST_ID}/loading`)).toBeNull();
    });

    it('should render alert when no quote is provided', async () => {
        store.dispatch(tradingExchangeActions.saveSelectedQuote(undefined));

        const { getByText, queryByText } = await renderScreen();

        expect(
            getByText(getTranslation('moduleTrading.tradingExchangeRevokeScreen.revokeErrorAlert')),
        ).toBeOnTheScreen();
        expect(queryByText(getTranslation('generic.buttons.continue'))).toBeNull();
        expect(errorSpy).toHaveBeenCalledTimes(1);
        expect(errorSpy).toHaveBeenCalledWith('No quote to confirm approval');
    });

    it.each(['GO_BACK', 'POP'])('should clear selected quote on %s', async actionType => {
        store.dispatch(tradingExchangeActions.saveSelectedQuote(testQuote));
        await renderScreen();

        const backAction: NavigationAction = { type: actionType };

        triggerRemovalAttempt(backAction);

        const selectedQuote = selectTradingExchangeSelectedQuote(store.getState());
        expect(selectedQuote).toBeUndefined();
        expect(mockedUseOnNavigationRemove.mock.calls.at(-1)?.[0].actionTypes).toEqual([
            'GO_BACK',
            'POP',
        ]);
    });

    it.each([{}, { shouldIncreaseLimit: true }])(
        'should render alert when no account is selected for %o',
        async params => {
            store.dispatch(tradingExchangeActions.setTradingAccountKey(undefined));

            const { getByText, queryByTestId } = await renderScreen(params);

            expect(
                getByText(
                    getTranslation('moduleTrading.tradingExchangeRevokeScreen.revokeErrorAlert'),
                ),
            ).toBeOnTheScreen();
            expect(queryByTestId('@step-cards/current')).toBeNull();
            expect(errorSpy).toHaveBeenCalledWith(
                'No account selected for exchange revoke details',
            );
        },
    );

    describe('when shouldIncreaseLimit is true', () => {
        it('should render the revoke as the first step with the approval and swap as next steps', async () => {
            const { getByText, getByTestId, getAllByTestId, queryByText, queryByTestId } =
                await renderScreen({ shouldIncreaseLimit: true });

            expect(
                getByText(
                    getTranslation('moduleTrading.tradingExchangeFlowScreen.revokeStep.title'),
                ),
            ).toBeOnTheScreen();
            expect(getByTestId('ExchangeApproval/LimitRevoke')).toBeOnTheScreen();
            expect(getByTestId(FEE_SELECTOR_ROW_TEST_ID)).toBeOnTheScreen();
            expect(queryByText('ETH Account #1')).toBeNull();
            expect(queryByText('Mercuryo')).toBeNull();
            expect(queryByTestId('@step-cards/finished')).toBeNull();

            const nextStepCards = getAllByTestId('@step-cards/next');
            expect(nextStepCards).toHaveLength(2);
            expect(nextStepCards[0]).toHaveTextContent(
                getTranslation('stepCards.stepper', { stepNumber: 2, stepCount: 3 }) +
                    getTranslation(
                        'moduleTrading.tradingExchangeFlowScreen.approveStep.nextStepTitle',
                    ),
            );
            expect(nextStepCards[1]).toHaveTextContent(
                getTranslation('stepCards.stepper', { stepNumber: 3, stepCount: 3 }) +
                    getTranslation(
                        'moduleTrading.tradingExchangeFlowScreen.swapStep.nextStepTitle',
                    ),
                { exact: false },
            );
        });
    });

    describe('analytics', () => {
        it('should report revoke-preview visit ', async () => {
            await renderScreen();

            expect(mockAnalyticsReport).toHaveBeenCalledWith({
                type: events.tradingExchangeEvent.name,
                payload: expect.objectContaining({ step: 'revoke-preview', action: 'visit' }),
            });
            expect(mockAnalyticsReport).toHaveBeenCalledTimes(1);
        });

        it('should report revoke-preview cancel on back navigation', async () => {
            store.dispatch(tradingExchangeActions.saveSelectedQuote(testQuote));
            await renderScreen();

            triggerRemovalAttempt({ type: 'GO_BACK' });

            expect(mockAnalyticsReport).toHaveBeenCalledWith({
                type: events.tradingExchangeEvent.name,
                payload: expect.objectContaining({ step: 'revoke-preview', action: 'cancel' }),
            });
        });
    });
});
