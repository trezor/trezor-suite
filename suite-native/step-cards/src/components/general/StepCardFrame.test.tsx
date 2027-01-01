import { Text } from 'react-native';

import { renderWithBasicProvider, screen } from '@suite-native/test-utils';

import { StepCardFrame } from './StepCardFrame';

const frame = (isRaised: boolean) => (
    <StepCardFrame isRaised={isRaised} testID="frame">
        <Text>Content</Text>
    </StepCardFrame>
);

describe('StepCardFrame', () => {
    it('renders a raised frame with a shadow', async () => {
        await renderWithBasicProvider(frame(true));

        expect(screen.getByTestId('frame')).toHaveStyle({ elevation: 2 });
    });

    it('renders an outlined frame without a shadow', async () => {
        await renderWithBasicProvider(frame(false));

        expect(screen.getByTestId('frame')).toHaveStyle({ elevation: undefined });
    });

    it('sizes the frame to its content at rest', async () => {
        await renderWithBasicProvider(frame(true));

        expect(screen.getByTestId('frame')).toHaveStyle({ height: 'auto', overflow: 'visible' });
    });

    it('raises the frame once it animates from the outlined look', async () => {
        const { rerender } = await renderWithBasicProvider(frame(false));

        await rerender(frame(true));

        expect(screen.getByTestId('frame')).toHaveStyle({ elevation: 2 });
    });

    it('drops the shadow when the frame turns outlined', async () => {
        const { rerender } = await renderWithBasicProvider(frame(true));

        await rerender(frame(false));

        expect(screen.getByTestId('frame')).toHaveStyle({ elevation: undefined });
    });
});
