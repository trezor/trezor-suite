import { type DefaultTheme } from 'styled-components';

// Categorical colours for the allocation bar, assigned in this fixed order and never cycled. The
// theme has no categorical set, so these are a validated one: on Suite's page surface every
// neighbouring pair stays apart for colour-blind and for full-colour readers, in light and in
// dark. Several light colours are below 3:1 against the surface, which is why the legend always
// names each segment and gives its number: the bar is never read by colour alone.
const LIGHT_SEGMENT_COLOURS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'] as const;
const DARK_SEGMENT_COLOURS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b'] as const;

type GetSegmentColourParams = {
    theme: DefaultTheme;
    /** The segment's place in the bar. */
    position: number;
    /** "Other" is not an asset, so it is neutral and never one of the series colours. */
    isOther: boolean;
};

export const getSegmentColour = ({ theme, position, isOther }: GetSegmentColourParams) => {
    if (isOther) {
        return theme.elementFillNeutralBold;
    }

    const colours = theme.variant === 'dark' ? DARK_SEGMENT_COLOURS : LIGHT_SEGMENT_COLOURS;

    return colours[position] ?? theme.elementFillNeutralBold;
};
