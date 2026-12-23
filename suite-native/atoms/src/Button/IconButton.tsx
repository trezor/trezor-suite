import { useState } from 'react';
import { type PressableProps, type ViewStyle } from 'react-native';
import { type AnimatedStyle } from 'react-native-reanimated';

import { Icon, type IconName } from '@suite-native/icons';
import {
    type NativeStyleObject,
    mergeNativeStyles,
    prepareNativeStyle,
    useNativeStyles,
} from '@trezor/styles-native';

import { type ButtonStyleProps, buttonStyle, capsuleButtonStyle } from './Button';
import { type ButtonColorProps, type ButtonSize } from './types';
import { useButtonPressAnimatedStyles } from './useButtonPressAnimatedStyles';
import { AnimatedPressable } from '../Animated/AnimatedPressable';
import { GlassBackground } from '../LiquidGlass/GlassBackground';
import { isLiquidGlassAvailable } from '../LiquidGlass/isLiquidGlassAvailable';
import { Loader } from '../Loader';
import {
    getButtonColors,
    iconButtonBorderRadiusMap,
    iconButtonPaddingMap,
    iconButtonToIconSizeMap,
} from './utils';

export type IconButtonProps = Omit<
    PressableProps,
    'style' | 'onPressIn' | 'onPressOut' | 'children'
> & {
    iconName: IconName;
    size?: ButtonSize;
    style?: NativeStyleObject | AnimatedStyle<ViewStyle>;
    isLoading?: boolean;
    isDisabled?: boolean;
    // Liquid Glass look where it is available: a capsule, with glass in place of the fill.
    hasGlassStyle?: boolean;
} & ButtonColorProps;

const iconButtonStyle = mergeNativeStyles([
    buttonStyle,
    prepareNativeStyle<ButtonStyleProps>((_, { size }) => ({
        alignSelf: 'center',
        // Padding must be set explicitly to override the base button size styles.
        paddingVertical: iconButtonPaddingMap[size],
        paddingHorizontal: iconButtonPaddingMap[size],
        borderRadius: iconButtonBorderRadiusMap[size],
    })),
]);

export const IconButton = ({
    iconName,
    testID,
    style,
    intent = 'brand',
    priority = 'primary',
    isInverse = false,
    size = 'large',
    isLoading = false,
    isDisabled = false,
    hasGlassStyle = false,
    ...pressableProps
}: IconButtonProps) => {
    const [isPressed, setIsPressed] = useState(false);
    const { applyStyle } = useNativeStyles();
    const hasDisabledState = isDisabled || isLoading;
    const hasGlass = hasGlassStyle && isLiquidGlassAvailable;
    // A disabled or critical fill carries the state, so only the other fills turn into glass.
    const hasGlassFill = hasGlass && !hasDisabledState && intent !== 'critical';
    const {
        backgroundColor: defaultBackground,
        onPressColor,
        contentColor,
    } = getButtonColors({
        intent,
        priority,
        isInverse,
        isDisabled: hasDisabledState,
    });

    const backgroundColor = hasGlassFill ? 'transparent' : defaultBackground;
    const animatedPressStyles = useButtonPressAnimatedStyles(
        isPressed,
        hasDisabledState,
        backgroundColor,
        onPressColor,
    );

    const handlePressIn = () => setIsPressed(true);
    const handlePressOut = () => setIsPressed(false);

    return (
        <AnimatedPressable
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={hasDisabledState}
            style={[
                ...animatedPressStyles,
                applyStyle(iconButtonStyle, {
                    size,
                    isFullWidth: false,
                    backgroundColor,
                }),
                hasGlass ? applyStyle(capsuleButtonStyle) : undefined,
                style,
            ]}
            testID={testID}
            {...pressableProps}
        >
            {hasGlassFill && <GlassBackground />}
            {isLoading ? (
                <Loader color={contentColor} />
            ) : (
                <Icon name={iconName} color={contentColor} size={iconButtonToIconSizeMap[size]} />
            )}
        </AnimatedPressable>
    );
};
