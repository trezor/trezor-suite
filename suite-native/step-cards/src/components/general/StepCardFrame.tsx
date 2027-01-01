import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import {
    Easing,
    interpolate,
    interpolateColor,
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withTiming,
} from 'react-native-reanimated';

import { AnimatedView } from '@suite-native/atoms';
import { type NativeStyleObject, prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const STEP_CARD_PHASE_DURATION = 250;

const frameStyle = prepareNativeStyle<{ isRaisedAndSettled: boolean }>(
    (utils, { isRaisedAndSettled }) => ({
        borderRadius: utils.borders.radii.r16,
        borderWidth: utils.borders.widths.small,

        extend: {
            condition: isRaisedAndSettled,
            style: {
                backgroundColor: utils.colors.surfaceFillRaised,
                ...utils.boxShadows.small,
            },
        },
    }),
);

export type StepCardFrameProps = {
    isRaised: boolean;
    contentStyle?: NativeStyleObject;
    testID?: string;
    children: ReactNode;
};

export const StepCardFrame = ({ isRaised, contentStyle, testID, children }: StepCardFrameProps) => {
    const { applyStyle, utils } = useNativeStyles();
    const [isSettled, setIsSettled] = useState(true);
    const raisedProgress = useSharedValue(isRaised ? 1 : 0);
    const resizeProgress = useSharedValue(1);
    const fromHeight = useSharedValue(0);
    const contentHeight = useSharedValue(0);
    const previousIsRaisedRef = useRef(isRaised);

    useLayoutEffect(() => {
        if (previousIsRaisedRef.current === isRaised) {
            return;
        }
        previousIsRaisedRef.current = isRaised;

        const colorDelay = isRaised ? 0 : STEP_CARD_PHASE_DURATION;
        const resizeDelay = isRaised ? STEP_CARD_PHASE_DURATION : 0;

        setIsSettled(false);
        fromHeight.set(contentHeight.get());
        resizeProgress.set(0);
        raisedProgress.set(
            withDelay(
                colorDelay,
                withTiming(isRaised ? 1 : 0, {
                    duration: STEP_CARD_PHASE_DURATION,
                    easing: Easing.linear,
                }),
            ),
        );
        resizeProgress.set(
            withDelay(
                resizeDelay,
                withTiming(1, { duration: STEP_CARD_PHASE_DURATION }, isFinished => {
                    if (isFinished) {
                        runOnJS(setIsSettled)(true);
                    }
                }),
            ),
        );
    }, [isRaised, raisedProgress, resizeProgress, fromHeight, contentHeight]);

    const { surfaceFillPage, surfaceFillRaised, borderNeutral } = utils.colors;
    const borderWidth = utils.borders.widths.small;

    const animatedStyle = useAnimatedStyle(() => ({
        backgroundColor: interpolateColor(
            raisedProgress.value,
            [0, 1],
            [surfaceFillPage, surfaceFillRaised],
        ),
        borderColor: interpolateColor(
            raisedProgress.value,
            [0, 1],
            [borderNeutral, surfaceFillRaised],
        ),
        height:
            resizeProgress.value < 1
                ? interpolate(
                      resizeProgress.value,
                      [0, 1],
                      [fromHeight.value, contentHeight.value],
                  ) +
                  2 * borderWidth
                : 'auto',
        overflow: resizeProgress.value < 1 ? 'hidden' : 'visible',
    }));

    const handleContentLayout = (event: LayoutChangeEvent) =>
        contentHeight.set(event.nativeEvent.layout.height);

    return (
        <AnimatedView
            style={[
                applyStyle(frameStyle, { isRaisedAndSettled: isRaised && isSettled }),
                animatedStyle,
            ]}
            testID={testID}
        >
            <View style={contentStyle} onLayout={handleContentLayout}>
                {children}
            </View>
        </AnimatedView>
    );
};
