import { type PropsWithChildren } from 'react';
import { useWindowDimensions } from 'react-native';
import { GestureDetector, type GestureType } from 'react-native-gesture-handler';
import {
    FadeIn,
    FadeOut,
    LinearTransition,
    type SharedValue,
    interpolate,
    useAnimatedStyle,
} from 'react-native-reanimated';

import { LinearGradient } from 'expo-linear-gradient';

import { AnimatedBox, useBannerAwareSafeAreaInsets } from '@suite-native/atoms';
import { Screen, type ScreenHeaderProps, useSideBarEdge } from '@suite-native/navigation';
import { useActiveColorScheme } from '@suite-native/theme';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { type ThemeColorVariant } from '@trezor/theme';

import { type BottomSheetControlProps } from '../hooks/useConfirmOnTrezorSheet';

const INDICATOR_WIDTH_RATIO = 0.1;

const gradientStyle = prepareNativeStyle(() => ({
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
    zIndex: 1000,
    pointerEvents: 'none',
}));

const contentContainerStyle = prepareNativeStyle<{
    colorVariant: ThemeColorVariant;
    windowWidth: number;
}>((utils, { colorVariant, windowWidth }) => ({
    flex: 1,
    backgroundColor: utils.colors.surfaceFillPage,
    borderWidth: utils.borders.widths.small,
    width: windowWidth + utils.borders.widths.small * 2,
    borderColor: colorVariant === 'dark' ? utils.colors.borderNeutral : 'transparent',
    position: 'absolute',
    top: 0,
    bottom: 0,
    alignSelf: 'center',
}));

const innerContainerStyle = prepareNativeStyle(() => ({
    paddingTop: 0,
}));

const indicatorStyle = prepareNativeStyle<{ colorVariant: ThemeColorVariant; windowWidth: number }>(
    (_, { colorVariant, windowWidth }) => ({
        alignSelf: 'center',
        width: windowWidth * INDICATOR_WIDTH_RATIO,
        height: 6,
        borderRadius: 4,
        backgroundColor:
            colorVariant === 'dark' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)',
    }),
);

export type ConfirmOnTrezorWrapperProps = PropsWithChildren<{
    controlRef?: React.Ref<BottomSheetControlProps>;
    isManualControlEnabled?: boolean;
    defaultHeader?: React.ReactNode;
    isCloseButtonDisabled?: boolean;
}> &
    ScreenHeaderProps;

type ConfirmOnTrezorContentProps = ConfirmOnTrezorWrapperProps & {
    translateY: SharedValue<number>;
    snapPoints: [number, number, number];
    isFullscreen: boolean;
    panGesture: GestureType;
};

export const ConfirmOnTrezorContent = ({
    translateY,
    snapPoints,
    isFullscreen,
    panGesture,
    children,
    defaultHeader,
}: ConfirmOnTrezorContentProps) => {
    const { applyStyle, utils } = useNativeStyles();
    const colorVariant = useActiveColorScheme();
    const { width: windowWidth } = useWindowDimensions();

    const insets = useBannerAwareSafeAreaInsets();
    const sideBarEdge = useSideBarEdge();
    // The full-screen header sits outside Screen, which normally provides this top inset.
    const topInset =
        sideBarEdge && defaultHeader ? Math.max(insets.top, utils.spacings.sp8) : insets.top;

    const gradientColor = utils.colors.surfaceFillPage;

    const [snap0, snap1, snap2] = snapPoints;

    const animatedSheetStyle = useAnimatedStyle(() => {
        const paddingTop = interpolate(translateY.value, [snap2, snap1, snap0], [topInset, 0, 0]);

        const borderRadius = interpolate(
            translateY.value,
            [snap2, snap1, snap0],
            [0, utils.borders.radii.r16, utils.borders.radii.r16],
        );

        return {
            transform: [{ translateY: translateY.value }],
            paddingTop,
            borderTopLeftRadius: borderRadius,
            borderTopRightRadius: borderRadius,
        };
    });

    const animatedHandleStyle = useAnimatedStyle(() => ({
        opacity: interpolate(translateY.value, [snap2, snap1, snap0], [0, 1, 1]),
        padding: interpolate(
            translateY.value,
            [snap2, snap1, snap0],
            [0, utils.spacings.sp16, utils.spacings.sp16],
        ),
    }));

    const animatedIndicatorStyle = useAnimatedStyle(() => ({
        height: interpolate(translateY.value, [snap2, snap1, snap0], [0, 4, 4]),
    }));

    const animatedGradientStyle = useAnimatedStyle(() => ({
        opacity: interpolate(translateY.value, [snap1, snap0], [0, 1]),
    }));

    return (
        <>
            <AnimatedBox style={[applyStyle(gradientStyle), animatedGradientStyle]} flex={1}>
                <LinearGradient
                    style={applyStyle(gradientStyle)}
                    colors={[`${gradientColor}00`, gradientColor]}
                    locations={[0, 1]}
                />
            </AnimatedBox>
            <AnimatedBox
                flex={1}
                style={[
                    applyStyle(contentContainerStyle, { colorVariant, windowWidth }),
                    animatedSheetStyle,
                ]}
                layout={LinearTransition}
            >
                <GestureDetector gesture={panGesture}>
                    <AnimatedBox style={animatedHandleStyle}>
                        <AnimatedBox
                            style={[
                                applyStyle(indicatorStyle, { colorVariant, windowWidth }),
                                animatedIndicatorStyle,
                            ]}
                        />
                    </AnimatedBox>
                </GestureDetector>
                {isFullscreen && (
                    <AnimatedBox exiting={FadeOut} entering={FadeIn}>
                        {defaultHeader}
                    </AnimatedBox>
                )}
                <Screen
                    systemThemeStyle={!isFullscreen ? 'light' : undefined}
                    containerStyle={applyStyle(innerContainerStyle)}
                >
                    {children}
                </Screen>
            </AnimatedBox>
        </>
    );
};
