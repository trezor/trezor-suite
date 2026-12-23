import { createContext, useContext, useState } from 'react';
import { type PressableProps, type ViewStyle } from 'react-native';
import { type AnimatedStyle } from 'react-native-reanimated';

import { Icon, type IconName } from '@suite-native/icons';
import {
    type NativeStyleObject,
    mergeNativeStyles,
    prepareNativeStyle,
    useNativeStyles,
} from '@trezor/styles-native';

import { type ButtonStyleProps, buttonStyle } from './Button';
import { type ButtonColorProps, type ButtonSize } from './types';
import { useButtonPressAnimatedStyles } from './useButtonPressAnimatedStyles';
import {
    getButtonColors,
    iconButtonBorderRadiusMap,
    iconButtonPaddingMap,
    iconButtonToIconSizeMap,
} from './utils';
import { AnimatedPressable } from '../Animated/AnimatedPressable';
import { GlassBackground } from '../LiquidGlass/GlassBackground';
import { isLiquidGlassAvailable } from '../LiquidGlass/isLiquidGlassAvailable';
import { Loader } from '../Loader';

export type IconButtonProps = Omit<
    PressableProps,
    'style' | 'onPressIn' | 'onPressOut' | 'children'
> & {
    iconName: IconName;
    size?: ButtonSize;
    style?: NativeStyleObject | AnimatedStyle<ViewStyle>;
    isLoading?: boolean;
    isDisabled?: boolean;
} & ButtonColorProps;

export const IconButtonToolbarContext = createContext(false);

const toolbarButtonStyle = prepareNativeStyle(utils => ({
    borderRadius: utils.borders.radii.round,
    width: utils.spacings.sp48,
    height: utils.spacings.sp48,
    paddingHorizontal: 0,
    paddingVertical: 0,
    extend: { condition: !isLiquidGlassAvailable, style: { ...utils.boxShadows.medium } },
}));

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
    ...pressableProps
}: IconButtonProps) => {
    const isInToolbar = useContext(IconButtonToolbarContext);
    const [isPressed, setIsPressed] = useState(false);
    const { applyStyle } = useNativeStyles();
    const hasDisabledState = isDisabled || isLoading;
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

    const toolbarBackground = isLiquidGlassAvailable ? 'transparent' : 'elementFillElevated';
    const backgroundColor =
        isInToolbar && !hasDisabledState ? toolbarBackground : defaultBackground;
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
                isInToolbar ? applyStyle(toolbarButtonStyle) : undefined,
                style,
            ]}
            testID={testID}
            {...pressableProps}
        >
            {isInToolbar && !hasDisabledState && <GlassBackground shape="capsule" />}
            {isLoading ? (
                <Loader color={contentColor} />
            ) : (
                <Icon
                    name={iconName}
                    color={contentColor}
                    size={isInToolbar ? 26 : iconButtonToIconSizeMap[size]}
                />
            )}
        </AnimatedPressable>
    );
};
