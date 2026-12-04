import { render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';

import { SegmentedBar } from './SegmentedBar';
import { intermediaryTheme } from '../../config/colors';

const countStyledRules = () =>
    Array.from(document.querySelectorAll<HTMLStyleElement>('style[data-styled]')).reduce(
        (count, style) => count + (style.sheet?.cssRules.length ?? 0),
        0,
    );

const renderBar = (ratio: number) => (
    <ThemeProvider theme={{ ...intermediaryTheme.light, variant: 'light' }}>
        <SegmentedBar
            data-testid="bar"
            segments={[
                { value: ratio, color: 'elementFillAccentVioletBold' },
                { value: 1 - ratio, color: 'elementFillBrandBold' },
                { value: 0, color: 'elementFillBrandBold' },
            ]}
        />
    </ThemeProvider>
);

describe('SegmentedBar', () => {
    it('renders one segment per non-zero value, sized by that value', () => {
        render(renderBar(0.25));

        const segments = screen.getAllByTestId('bar/segment');

        expect(segments).toHaveLength(2);
        expect(segments.map(segment => getComputedStyle(segment).flexGrow)).toEqual([
            '0.25',
            '0.75',
        ]);
    });

    it('adds no CSS rules when the values change', () => {
        const { rerender } = render(renderBar(0.5));
        const rulesAfterFirstRender = countStyledRules();

        for (let i = 1; i <= 50; i++) {
            rerender(renderBar(i / 51));
        }

        expect(rulesAfterFirstRender).toBeGreaterThan(0);
        expect(countStyledRules()).toBe(rulesAfterFirstRender);
    });
});
