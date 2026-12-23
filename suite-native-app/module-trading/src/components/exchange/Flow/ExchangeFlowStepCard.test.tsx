import { Text } from 'react-native';

import { getTranslation } from '@suite-native/intl';
import { screen, userEvent, within } from '@suite-native/test-utils-store';

import { ExchangeFlowStepCard } from './ExchangeFlowStepCard';
import { renderWithTradingProvider } from '../../../test-utils/tradingTestUtils';
import {
    type ExchangeFlowStep,
    type ExchangeFlowStepCardRole,
} from '../../../utils/exchange/exchangeFlowSteps';

const mockShowApprovalRequiredAlert = jest.fn();
jest.mock('../../../hooks/exchange/useExchangeApprovalRequiredAlert', () => ({
    useExchangeApprovalRequiredAlert: () => mockShowApprovalRequiredAlert,
}));

const APPROVE_TITLE = getTranslation(
    'moduleTrading.tradingExchangeFlowScreen.approveStep.nextStepTitle',
);
const APPROVAL_REQUIRED = getTranslation(
    'moduleTrading.tradingExchangeFlowScreen.swapStep.approvalRequired',
);

const stepCard = (role: ExchangeFlowStepCardRole, step: ExchangeFlowStep = 'approval') => (
    <ExchangeFlowStepCard step={step} role={role} stepNumber={1} stepCount={2}>
        <Text>Step content</Text>
    </ExchangeFlowStepCard>
);

const renderCard = (role: ExchangeFlowStepCardRole, step?: ExchangeFlowStep) =>
    renderWithTradingProvider(stepCard(role, step), { tradeType: 'exchange' });

describe('ExchangeFlowStepCard', () => {
    beforeEach(() => {
        mockShowApprovalRequiredAlert.mockClear();
    });

    it('renders the step content in the current card', async () => {
        await renderCard('current');

        expect(screen.getByTestId('@step-cards/current')).toHaveTextContent('Step content', {
            exact: false,
        });
    });

    it('renders the step title in the finished card without the content', async () => {
        await renderCard('finished');

        expect(
            within(screen.getByTestId('@step-cards/finished')).getByText(APPROVE_TITLE),
        ).toBeOnTheScreen();
        expect(screen.queryByText('Step content')).not.toBeOnTheScreen();
    });

    it('renders the approval as a next step without the lock and not pressable', async () => {
        await renderCard('next');

        expect(
            within(screen.getByTestId('@step-cards/next')).getByText(APPROVE_TITLE),
        ).toBeOnTheScreen();
        expect(screen.queryByText(APPROVAL_REQUIRED)).not.toBeOnTheScreen();
        expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    });

    it('shows the approval required lock on the next swap step and opens the alert on press', async () => {
        await renderCard('next', 'preview');

        expect(screen.getByText(APPROVAL_REQUIRED)).toBeOnTheScreen();

        await userEvent.press(screen.getByRole('button'));

        expect(mockShowApprovalRequiredAlert).toHaveBeenCalledTimes(1);
    });

    it('renders nothing for a hidden step', async () => {
        await renderCard('hidden');

        expect(screen.queryByText(APPROVE_TITLE)).not.toBeOnTheScreen();
    });

    it('collapses the finished step away when it gets hidden', async () => {
        const { rerender } = await renderCard('finished');

        await rerender(stepCard('hidden'));

        expect(screen.queryByText(APPROVE_TITLE)).not.toBeOnTheScreen();
    });
});
