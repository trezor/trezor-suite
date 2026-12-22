import { type ReactNode } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from 'styled-components';

import { Select, SelectOption } from './Select';
import { SelectFallback } from './SelectFallback';
import { intermediaryTheme } from '../../../config/colors';

const options = [
    { label: 'Low', value: 'low' },
    { label: 'High', value: 'high' },
];

const renderWithTheme = (children: ReactNode) =>
    render(
        <ThemeProvider theme={{ ...intermediaryTheme.light, variant: 'light' }}>
            {children}
        </ThemeProvider>,
    );

// jsdom has no layout, so the tallest `min-height` inside stands for the rendered height.
const getReservedHeight = (container: HTMLElement) =>
    Math.max(
        ...Array.from(
            container.querySelectorAll('*'),
            element => parseFloat(getComputedStyle(element).minHeight) || 0,
        ),
    );

describe('Select', () => {
    // Load the react-select part once up front: on a busy CI runner its first transform and evaluation
    // take seconds, and an import error fails here loudly instead of leaving the fallback on screen.
    beforeAll(() => import('./SelectInner'), 30_000);

    it('renders its form cell at once and the react-select control once that loads', async () => {
        const onChange = jest.fn();

        renderWithTheme(
            <Select
                data-testid="@select"
                bottomText="Pick a fee"
                options={options}
                onChange={onChange}
            />,
        );

        expect(screen.getByText('Pick a fee')).toBeInTheDocument();
        expect(screen.queryByTestId('@select/input')).not.toBeInTheDocument();

        await userEvent.click(await screen.findByTestId('@select/input'));
        await userEvent.click(await screen.findByTestId('@select/option/high'));

        expect(onChange).toHaveBeenCalledWith(
            options[1],
            expect.objectContaining({ clearValue: expect.any(Function) }),
        );
    });

    it.each([
        { size: 'small', isClean: false, height: 36 },
        { size: 'small', isClean: true, height: 36 },
        { size: 'medium', isClean: false, height: 44 },
        { size: 'large', isClean: false, height: 56 },
    ] as const)(
        'is as high as its placeholder (size $size, isClean $isClean)',
        async ({ size, isClean, height }) => {
            const placeholder = renderWithTheme(<SelectFallback size={size} isClean={isClean} />);
            const select = renderWithTheme(
                <Select data-testid="@select" options={options} size={size} isClean={isClean} />,
            );
            await screen.findByTestId('@select/input');

            expect(getReservedHeight(placeholder.container)).toBe(height);
            expect(getReservedHeight(select.container)).toBe(height);
        },
    );

    it('renders the default option inside a custom option component', async () => {
        renderWithTheme(
            <Select
                data-testid="@select"
                options={options}
                components={{
                    Option: props => (
                        <SelectOption {...props} size="small" data-testid="@custom">
                            <span>{props.children} (custom)</span>
                        </SelectOption>
                    ),
                }}
            />,
        );

        await userEvent.click(await screen.findByTestId('@select/input'));

        expect(await screen.findByTestId('@custom/option/high')).toHaveTextContent('High (custom)');
    });
});
