import styled, { useTheme } from 'styled-components';

import { isSignValuePositive } from '@suite-common/formatters';
import { type SignValue } from '@suite-common/suite-types';

const StyledSign = styled.span<{ $color: string }>`
    color: ${({ $color }) => $color};
    width: 1ch;
    /* stylelint-disable-next-line trezor/dimension-token-values -- Optical spacing relative to the sign glyph. */
    margin-right: 0.1ch;
`;

interface SignProps {
    value: SignValue;
    placeholderOnly?: boolean;
    grayscale?: boolean;
    showMinusSign?: boolean;
    grayscaleColor?: string;
}

export const Sign = ({
    value,
    placeholderOnly,
    grayscale,
    showMinusSign = true,
    grayscaleColor,
}: SignProps) => {
    const theme = useTheme();
    const defaultColor = grayscaleColor ?? 'inherit';

    if (value === undefined || value === null) {
        return null;
    }

    const isValuePositive = isSignValuePositive(value);

    if (placeholderOnly) {
        return <StyledSign $color="transparent">+</StyledSign>;
    }

    if (isValuePositive) {
        return <StyledSign $color={grayscale ? defaultColor : theme.contentPositive}>+</StyledSign>;
    }

    if (!isValuePositive && showMinusSign) {
        return <StyledSign $color={grayscale ? defaultColor : theme.contentNegative}>–</StyledSign>;
    }

    return null;
};
