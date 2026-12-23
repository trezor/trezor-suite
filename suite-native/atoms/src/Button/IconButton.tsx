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

export const IconButtonToolbarContext = createContext<'side' | 'header' | undefined>(undefined);

const glassButtonStyle = prepareNativeStyle(({ borders }) => ({
    borderRadius: borders.radii.round,
}));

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
    const toolbar = useContext(IconButtonToolbarContext);
    const isInSideBar = toolbar === 'side';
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

    const hasGlassBackground =
        isLiquidGlassAvailable &&
        !hasDisabledState &&
        (isInSideBar ||
            (toolbar === 'header' &&
                intent === 'neutral' &&
                priority === 'secondary' &&
                !isInverse));
    const solidBackground =
        isInSideBar && !hasDisabledState ? 'elementFillElevated' : defaultBackground;
    const backgroundColor = hasGlassBackground ? 'transparent' : solidBackground;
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
            hitSlop={hasGlassBackground && !isInSideBar && size === 'medium' ? 2 : undefined}
            style={[
                ...animatedPressStyles,
                applyStyle(iconButtonStyle, {
                    size,
                    isFullWidth: false,
                    backgroundColor,
                }),
                isInSideBar ? applyStyle(toolbarButtonStyle) : undefined,
                hasGlassBackground ? applyStyle(glassButtonStyle) : undefined,
                style,
            ]}
            testID={testID}
            {...pressableProps}
        >
            {hasGlassBackground && <GlassBackground shape="capsule" />}
            {isLoading ? (
                <Loader color={contentColor} />
            ) : (
                <Icon
                    name={iconName}
                    color={contentColor}
                    size={isInSideBar ? 26 : iconButtonToIconSizeMap[size]}
                />
            )}
        </AnimatedPressable>
    );
};
