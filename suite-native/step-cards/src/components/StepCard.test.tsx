import { Text } from 'react-native';

import { getTranslation } from '@suite-native/intl';
import { renderWithBasicProvider, screen } from '@suite-native/test-utils';

import { StepCard, type StepCardProps } from './StepCard';

const CURRENT: StepCardProps = {
    variant: 'current',
    stepNumber: 2,
    stepCount: 3,
    children: <Text>Approve spending</Text>,
};
const NEXT: StepCardProps = { variant: 'next', stepNumber: 2, stepCount: 3, title: 'Approve' };
const FINISHED: StepCardProps = { variant: 'finished', title: 'Approve' };

describe('StepCard', () => {
    it('renders the current step with its stepper and content', async () => {
        await renderWithBasicProvider(<StepCard {...CURRENT} />);

        expect(screen.getByTestId('@step-cards/current')).toHaveTextContent(
            `${getTranslation('stepCards.stepper', { stepNumber: 2, stepCount: 3 })}Approve spending`,
        );
    });

    it('renders the finished step with a completed connector below it', async () => {
        await renderWithBasicProvider(<StepCard {...FINISHED} />);

        expect(screen.getByText('Approve')).toBeOnTheScreen();
        expect(screen.getByTestId('@step-cards/connector/completed')).toBeOnTheScreen();
    });

    it('renders the next step with a pending connector above it', async () => {
        await renderWithBasicProvider(<StepCard {...NEXT} />);

        expect(screen.getByTestId('@step-cards/next')).toHaveTextContent(
            `${getTranslation('stepCards.stepper', { stepNumber: 2, stepCount: 3 })}Approve`,
        );
        expect(screen.getByTestId('@step-cards/connector/pending')).toBeOnTheScreen();
    });

    it('switches the look when the variant changes', async () => {
        const { rerender } = await renderWithBasicProvider(<StepCard {...NEXT} />);

        await rerender(<StepCard {...CURRENT} />);
        expect(screen.getByText('Approve spending')).toBeOnTheScreen();

        await rerender(<StepCard {...FINISHED} />);
        expect(screen.queryByText('Approve spending')).not.toBeOnTheScreen();
        expect(screen.getByTestId('@step-cards/finished')).toBeOnTheScreen();
    });
});
