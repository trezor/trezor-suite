import { type Ref } from 'react';
import {
    PixelRatio,
    Text as RNText,
    type TextProps as RNTextProps,
    type TextInstance,
    type TextStyle,
    useWindowDimensions,
} from 'react-native';

import {
    type NativeStyleObject,
    mergeNativeStyleObjects,
    prepareNativeStyle,
    useNativeStyles,
} from '@trezor/styles-native';
import { type Color, type NativeTypographyStyle } from '@trezor/theme';

import { type TestProps } from './types';

export const textPriorities = ['primary', 'secondary'] as const;
export type TextPriority = (typeof textPriorities)[number];

export interface PressableTextProps extends Omit<RNTextProps, 'style'>, TestProps {
    variant?: NativeTypographyStyle;
    color?: Color;
    priority?: TextPriority;
    textAlign?: TextStyle['textAlign'];
    style?: NativeStyleObject;
    ref?: Ref<TextInstance>;
}

export type TextProps = PressableTextProps;

type TextStyleProps = {
    variant: NativeTypographyStyle;
    color: Color;
    priority: TextPriority;
    textAlign: TextStyle['textAlign'];
};

export const TITLE_MAX_FONT_MULTIPLIER = 1.5;
export const TEXT_MAX_FONT_MULTIPLIER = 2;
// The first text size above the default (Android 1.15, iOS 1.12) keeps the default layouts.
const LARGE_TEXT_FONT_SCALE = 1.2;

/**
 * Accessibility inducted enlarging of font sizes is limited to prevent layout overflows.
 * Our UI design is not prepared for unlimited up-scaling.
 */
const variantToMaxFontSizeMultiplier = {
    'headline-lg': TITLE_MAX_FONT_MULTIPLIER,
    'headline-md': TITLE_MAX_FONT_MULTIPLIER,
    'headline-sm': TITLE_MAX_FONT_MULTIPLIER,
    'body-md-strong': TITLE_MAX_FONT_MULTIPLIER,
    'body-md': TEXT_MAX_FONT_MULTIPLIER,
    'body-sm-strong': TEXT_MAX_FONT_MULTIPLIER,
    'body-sm': TEXT_MAX_FONT_MULTIPLIER,
    'body-xs': TEXT_MAX_FONT_MULTIPLIER,
} as const satisfies Record<NativeTypographyStyle, number>;

export const getAccessibilityFontScale = (
    variant?: NativeTypographyStyle,
    fontScale = PixelRatio.getFontScale(),
) => {
    const maxFontScale = variant
        ? variantToMaxFontSizeMultiplier[variant]
        : TEXT_MAX_FONT_MULTIPLIER;

    return fontScale < maxFontScale ? fontScale : maxFontScale;
};

export const useIsLargeTextScale = () => useWindowDimensions().fontScale >= LARGE_TEXT_FONT_SCALE;

/**
 * Defines maximal layout scale multiplier based on device accessibility settings.
 */
export const ACCESSIBILITY_FONTSIZE_MULTIPLIER = getAccessibilityFontScale();

const textStyle = prepareNativeStyle<TextStyleProps>(
    (utils, { variant, color, priority, textAlign }) => ({
        ...utils.typography[variant],
        color: utils.colors[color],
        textAlign,

        extend: {
            condition: priority === 'secondary',
            style: {
                color: utils.transparentize(0.26, utils.colors[color]),
            },
        },
    }),
);

export const Text = ({
    variant = 'body-md',
    color = 'contentPrimary',
    priority = 'primary',
    textAlign = 'left',
    style = {},
    children,
    ref,
    ...otherProps
}: TextProps) => {
    const { applyStyle } = useNativeStyles();
    const maxFontSizeMultiplier = getAccessibilityFontScale(variant);

    return (
        <RNText
            style={mergeNativeStyleObjects([
                applyStyle(textStyle, { variant, color, priority, textAlign }),
                style,
            ])}
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            {...otherProps}
            ref={ref}
        >
            {children}
        </RNText>
    );
};

Text.displayName = 'Text';
