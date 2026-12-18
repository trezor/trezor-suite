import { getTranslation } from '@suite-native/intl';
import { screen, userEvent } from '@suite-native/test-utils-store';

import { ExchangeFlowNextStepCard } from './ExchangeFlowNextStepCard';
import { renderWithTradingProvider } from '../../../test-utils/tradingTestUtils';
import { type ExchangeFlowStep } from '../../../utils/exchange/exchangeFlowSteps';

const mockShowApprovalRequiredAlert = jest.fn();
jest.mock('../../../hooks/exchange/useExchangeApprovalRequiredAlert', () => ({
    useExchangeApprovalRequiredAlert: () => mockShowApprovalRequiredAlert,
}));

const APPROVAL_REQUIRED = getTranslation(
    'moduleTrading.tradingExchangeFlowScreen.swapStep.approvalRequired',
);

const renderCard = (step: ExchangeFlowStep) =>
    renderWithTradingProvider(
        <ExchangeFlowNextStepCard step={step} stepNumber={2} stepCount={2} />,
        { tradeType: 'exchange' },
    );

describe('ExchangeFlowNextStepCard', () => {
    beforeEach(() => {
        mockShowApprovalRequiredAlert.mockClear();
    });

    it('shows the approval required lock on the swap step and opens the alert on press', async () => {
        await renderCard('preview');

        expect(screen.getByText(APPROVAL_REQUIRED)).toBeOnTheScreen();

        await userEvent.press(screen.getByRole('button'));

        expect(mockShowApprovalRequiredAlert).toHaveBeenCalledTimes(1);
    });

    it('renders the approval step without the lock and not pressable', async () => {
        await renderCard('approval');

        expect(screen.queryByText(APPROVAL_REQUIRED)).not.toBeOnTheScreen();
        expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    });
});
