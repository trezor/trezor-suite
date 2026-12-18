import { renderWithBasicProvider, screen, userEvent } from '@suite-native/test-utils';

import { NextStepCard } from './NextStepCard';

describe('NextStepCard', () => {
    it('calls onPress when the card is pressed', async () => {
        const onPress = jest.fn();
        await renderWithBasicProvider(
            <NextStepCard stepNumber={2} stepCount={2} title="Swap" onPress={onPress} />,
        );

        await userEvent.press(screen.getByRole('button'));

        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('is not a button without onPress', async () => {
        await renderWithBasicProvider(<NextStepCard stepNumber={2} stepCount={2} title="Swap" />);

        expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    });
});
