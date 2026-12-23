import { Text } from 'react-native';

import { getTranslation } from '@suite-native/intl';
import { renderWithBasicProvider, screen, within } from '@suite-native/test-utils';

import { ExchangeFlowStepCard } from './ExchangeFlowStepCard';
import { type ExchangeFlowStepCardRole } from '../../../utils/exchange/exchangeFlowSteps';

jest.mock('./ExchangeFlowNextStepCard', () => ({
    ExchangeFlowNextStepCard: ({ step }: { step: string }) => {
        const { Text: MockText } = jest.requireActual('react-native');

        return <MockText>{`next ${step}`}</MockText>;
    },
}));

const renderCard = (role: ExchangeFlowStepCardRole) =>
    renderWithBasicProvider(
        <ExchangeFlowStepCard step="approval" role={role} stepNumber={1} stepCount={2}>
            <Text>Step content</Text>
        </ExchangeFlowStepCard>,
    );

describe('ExchangeFlowStepCard', () => {
    it('renders the step content in the current card', async () => {
        await renderCard('current');

        expect(screen.getByTestId('@step-cards/current')).toHaveTextContent('Step content', {
            exact: false,
        });
    });

    it('renders the step title in the finished card without the content', async () => {
        await renderCard('finished');

        expect(
            within(screen.getByTestId('@step-cards/finished')).getByText(
                getTranslation('moduleTrading.tradingExchangeFlowScreen.approveStep.nextStepTitle'),
            ),
        ).toBeOnTheScreen();
        expect(screen.queryByText('Step content')).not.toBeOnTheScreen();
    });

    it('renders the next step card without the content', async () => {
        await renderCard('next');

        expect(screen.getByText('next approval')).toBeOnTheScreen();
        expect(screen.queryByText('Step content')).not.toBeOnTheScreen();
    });

    it('renders nothing for a hidden step', async () => {
        await renderCard('hidden');

        expect(screen.toJSON()).toBeNull();
    });
});
