import { Text } from '@suite-native/atoms';
import { getTranslation } from '@suite-native/intl';
import { screen, within } from '@suite-native/test-utils-store';

import {
    ExchangeFlowStepsLayout,
    type ExchangeFlowStepsLayoutProps,
} from './ExchangeFlowStepsLayout';
import {
    type ExchangeFlowFooterState,
    useExchangeFlowFooter,
} from '../../../hooks/exchange/useExchangeFlowFooter';
import { renderWithTradingProvider } from '../../../test-utils/tradingTestUtils';

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useRoute: () => ({ key: 'TradingExchangeFlow', name: 'TradingExchangeFlow', params: {} }),
    useNavigation: () => ({ setOptions: jest.fn() }),
}));

jest.mock('./ExchangeFlowFooter', () => ({
    ExchangeFlowFooter: ({ state }: { state: ExchangeFlowFooterState }) => {
        const { Text: MockText } = jest.requireActual('react-native');

        return <MockText>{`footer ${state.type}`}</MockText>;
    },
}));

jest.mock('./ExchangeFlowBelowCards', () => ({
    ExchangeFlowBelowCards: ({ state }: { state?: ExchangeFlowFooterState }) => {
        const { Text: MockText } = jest.requireActual('react-native');

        return <MockText>{`below cards ${state?.type}`}</MockText>;
    },
}));

const APPROVAL_FOOTER: ExchangeFlowFooterState = {
    type: 'approval',
    isReady: true,
    flowType: 'approve',
};

const StepContent = ({ footer }: { footer?: ExchangeFlowFooterState }) => {
    useExchangeFlowFooter(footer);

    return <Text>Current step content</Text>;
};

const REVOKE_NEXT_TITLE = getTranslation(
    'moduleTrading.tradingExchangeFlowScreen.revokeStep.nextStepTitle',
);
const APPROVE_NEXT_TITLE = getTranslation(
    'moduleTrading.tradingExchangeFlowScreen.approveStep.nextStepTitle',
);
const SWAP_NEXT_TITLE = getTranslation(
    'moduleTrading.tradingExchangeFlowScreen.swapStep.nextStepTitle',
);

const renderLayout = ({
    approvalStatus,
    currentStep,
    footer = APPROVAL_FOOTER,
}: Pick<ExchangeFlowStepsLayoutProps, 'approvalStatus' | 'currentStep'> & {
    footer?: ExchangeFlowFooterState;
}) =>
    renderWithTradingProvider(
        <ExchangeFlowStepsLayout approvalStatus={approvalStatus} currentStep={currentStep}>
            <StepContent footer={footer} />
        </ExchangeFlowStepsLayout>,
        { tradeType: 'exchange' },
    );

describe('ExchangeFlowStepsLayout', () => {
    it('renders the step content in the current step card with its footer', async () => {
        await renderLayout({ approvalStatus: 'needs_approval', currentStep: 'approval' });

        expect(screen.getByTestId('@step-cards/current')).toHaveTextContent(
            getTranslation('stepCards.stepper', { stepNumber: 1, stepCount: 2 }) +
                'Current step content',
            { exact: false },
        );
        expect(screen.getByText('footer approval')).toBeOnTheScreen();
        expect(screen.getByText('below cards approval')).toBeOnTheScreen();
        expect(screen.getByTestId('@screen/sub-header/title')).toHaveTextContent(
            getTranslation('moduleTrading.tradingExchangeFlowScreen.screenTitle'),
        );
    });

    it('renders the finished and next step cards around the current step', async () => {
        await renderLayout({ approvalStatus: 'needs_revoke', currentStep: 'approval' });

        expect(
            within(screen.getByTestId('@step-cards/finished')).getByText(REVOKE_NEXT_TITLE),
        ).toBeOnTheScreen();
        expect(screen.getByTestId('@step-cards/next')).toHaveTextContent(
            getTranslation('stepCards.stepper', { stepNumber: 3, stepCount: 3 }) + SWAP_NEXT_TITLE,
            { exact: false },
        );
    });

    it('hides the steps before the last finished one', async () => {
        await renderLayout({ approvalStatus: 'needs_revoke', currentStep: 'preview' });

        expect(screen.getAllByTestId('@step-cards/finished')).toHaveLength(1);
        expect(
            within(screen.getByTestId('@step-cards/finished')).getByText(APPROVE_NEXT_TITLE),
        ).toBeOnTheScreen();
        expect(screen.queryByText(REVOKE_NEXT_TITLE)).not.toBeOnTheScreen();
    });

    it('renders no footer after a failed confirmation', async () => {
        await renderLayout({
            approvalStatus: 'needs_approval',
            currentStep: 'approval',
            footer: {
                type: 'confirming',
                flowType: 'approve',
                isFailed: true,
                forceStatus: jest.fn(),
                approvalTxid: null,
                transactionStatus: { isConfirmed: false, isFailed: true, isPending: false },
            },
        });

        expect(screen.queryByText(/^footer/)).not.toBeOnTheScreen();
        expect(screen.getByText('below cards confirming')).toBeOnTheScreen();
    });
});
