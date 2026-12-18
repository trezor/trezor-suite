import { type CSSProperties } from 'react';

import { typographyStylesBase } from '@trezor/theme';
import { clamp } from '@trezor/utils';

const {
    fontSize: maxFontSize,
    lineHeight,
    fontWeight,
    letterSpacing,
} = typographyStylesBase['headline-md'];

export const AMOUNT_INPUT_HEIGHT = lineHeight;

const FULL_SIZE_AMOUNT_LENGTH = 12;
const MIN_AMOUNT_FONT_SIZE = Math.ceil(maxFontSize / 2);

export const getAmountInputStyle = (displayValue: string): CSSProperties => {
    const scaledFontSize = clamp(
        Math.floor((maxFontSize * FULL_SIZE_AMOUNT_LENGTH) / displayValue.length),
        MIN_AMOUNT_FONT_SIZE,
        maxFontSize,
    );

    return {
        fontSize: scaledFontSize,
        lineHeight: `${lineHeight}px`,
        height: lineHeight,
        fontWeight,
        letterSpacing,
        fontFeatureSettings: 'normal',
    };
};
