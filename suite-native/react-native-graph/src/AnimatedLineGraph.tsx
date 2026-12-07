import { type ReactElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import {
    FadeInDown,
    FadeInUp,
    cancelAnimation,
    runOnJS,
    useAnimatedReaction,
    useDerivedValue,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';

import {
    Canvas,
    Circle,
    Group,
    LinearGradient,
    Path,
    type PathCommand,
    Shadow,
    type SkPath,
    Skia,
    mix,
    vec,
} from '@shopify/react-native-skia';

import { AnimatedView } from '@suite-native/atoms';
import { clamp, hexToRgba } from '@trezor/utils';

import { BlurOverlay } from './BlurOverlay';
import {
    createGraphPath,
    createGraphPathWithGradient,
    getGraphPathRange,
    getPointsInRange,
    getXInRange,
} from './CreateGraphPath';
import { DefaultGraphEvent } from './DefaultGraphEvent';
import { getYForX } from './GetYForX';
import type { AnimatedLineGraphProps, GraphEventWithCords, GraphPathRange } from './LineGraphProps';
import { LoadingLine } from './LoadingLine';
import { SelectionDot as DefaultSelectionDot } from './SelectionDot';
import { useEventTooltipProps } from './hooks/useEventTooltipProps';
import { usePanGesture } from './hooks/usePanGesture';
import { getSixDigitHex } from './utils/getSixDigitHex';

const INDICATOR_RADIUS = 7;
const INDICATOR_BORDER_MULTIPLIER = 1.3;
const INDICATOR_PULSE_BLUR_RADIUS_SMALL = INDICATOR_RADIUS * INDICATOR_BORDER_MULTIPLIER;
const INDICATOR_PULSE_BLUR_RADIUS_BIG = INDICATOR_RADIUS * INDICATOR_BORDER_MULTIPLIER + 20;

export function AnimatedLineGraph<TEventPayload extends object>({
    points: allPoints,
    color,
    gradientFillColors,
    lineThickness = 3,
    range,
    enableFadeInMask,
    enablePanGesture = false,
    onPointSelected,
    onGestureStart,
    onGestureEnd,
    panGestureDelay = 300,
    SelectionDot = DefaultSelectionDot,
    SelectionTooltip,
    enableIndicator = false,
    indicatorPulsating = false,
    horizontalPadding = enableIndicator
        ? Math.ceil(INDICATOR_RADIUS * INDICATOR_BORDER_MULTIPLIER)
        : 0,
    verticalPadding = lineThickness,
    TopAxisLabel,
    BottomAxisLabel,
    events,
    EventComponent = DefaultGraphEvent,
    EventTooltipComponent,
    onEventHover,
    loading = false,
    loadingLineColor = '#d9d9d9',
    blurOverlay = false,
    enforceIntensity,
    showPlaceholder = false,
    ...props
}: AnimatedLineGraphProps<TEventPayload>): ReactElement {
    const [width, setWidth] = useState(0);
    const [height, setHeight] = useState(0);
    const interpolateProgress = useSharedValue(0);

    const [eventsWithCords, setEventsWithCords] = useState<
        GraphEventWithCords<TEventPayload>[] | null
    >(null);
    const { eventTooltipProps, handleDisplayEventTooltip } = useEventTooltipProps(
        eventsWithCords,
        onEventHover,
    );

    const { gesture, isActive, x } = usePanGesture({
        enabled: enablePanGesture,
        holdDuration: panGestureDelay,
    });
    const circleX = useSharedValue(0);
    const circleY = useSharedValue(0);
    const pathEnd = useSharedValue(0);
    const indicatorRadius = useSharedValue(enableIndicator ? INDICATOR_RADIUS : 0);
    const indicatorBorderRadius = useDerivedValue(
        () => indicatorRadius.value * INDICATOR_BORDER_MULTIPLIER,
    );

    const pulseTrigger = useDerivedValue(() => (isActive.value ? 1 : 0));
    const indicatorPulseAnimation = useSharedValue(0);
    const indicatorPulseRadius = useDerivedValue(() => {
        if (pulseTrigger.value === 0) {
            return mix(
                indicatorPulseAnimation.value,
                INDICATOR_PULSE_BLUR_RADIUS_SMALL,
                INDICATOR_PULSE_BLUR_RADIUS_BIG,
            );
        }

        return 0;
    });
    const indicatorPulseOpacity = useDerivedValue(() => {
        if (pulseTrigger.value === 0) {
            return mix(indicatorPulseAnimation.value, 1, 0);
        }

        return 0;
    });

    const positions = useDerivedValue(() => [
        0,
        Math.min(0.15, pathEnd.value),
        pathEnd.value,
        pathEnd.value,
        1,
    ]);

    const onLayout = useCallback(({ nativeEvent: { layout } }: LayoutChangeEvent) => {
        setWidth(Math.round(layout.width));
        setHeight(Math.round(layout.height));
    }, []);

    const straightLine = useMemo(() => {
        const pathBuilder = Skia.PathBuilder.Make();
        pathBuilder.moveTo(0, height / 2);
        for (let i = 0; i < width - 1; i += 2) {
            const x = i;
            const y = height / 2;
            pathBuilder.cubicTo(x, y, x, y, x, y);
        }

        return pathBuilder.build();
    }, [height, width]);

    const paths = useSharedValue<{ from?: SkPath; to?: SkPath }>({});
    const gradientPaths = useSharedValue<{ from?: SkPath; to?: SkPath }>({});
    const commands = useSharedValue<PathCommand[]>([]);
    const [commandsChanged, setCommandsChanged] = useState(0);
    const pointSelectedIndex = useRef<number | undefined>(undefined);

    const pathRange: GraphPathRange = useMemo(
        () => getGraphPathRange(allPoints, range),
        [allPoints, range],
    );

    const pointsInRange = useMemo(
        () => getPointsInRange(allPoints, pathRange),
        [allPoints, pathRange],
    );

    const drawingWidth = useMemo(() => width - 2 * horizontalPadding, [horizontalPadding, width]);

    const lineWidth = useMemo(() => {
        const lastPoint = pointsInRange[pointsInRange.length - 1];

        if (lastPoint == null) return drawingWidth;

        return Math.max(getXInRange(drawingWidth, lastPoint.date, pathRange.x), 0);
    }, [drawingWidth, pathRange.x, pointsInRange]);

    const indicatorX = useDerivedValue(() => Math.floor(lineWidth) + horizontalPadding);
    const indicatorY = useDerivedValue(() => getYForX(commands.value, indicatorX.value) || 0);

    const indicatorPulseColor = useMemo(() => hexToRgba(color, 0.4), [color]);

    const shouldFillGradient = gradientFillColors != null;

    const calculateEventsPoints = useCallback(() => {
        if (events) {
            const eventsWithCords: GraphEventWithCords<TEventPayload>[] = [];
            events.forEach(e => {
                const eventX = getXInRange(drawingWidth, e.date, pathRange.x) + horizontalPadding;
                const eventY = getYForX(commands.value, eventX) ?? 0;
                eventsWithCords.push({ ...e, x: eventX, y: eventY });
            });
            setEventsWithCords(eventsWithCords);
        }
    }, [commands, drawingWidth, events, horizontalPadding, pathRange.x]);

    // The path animation callback is created when the animation starts, so it calls the latest
    // `calculateEventsPoints` through this ref to draw `events` that changed in the meantime.
    const latestCalculateEventsPoints = useRef(calculateEventsPoints);
    const isPathAnimating = useRef(false);
    const handlePathAnimationEnd = useCallback(() => {
        isPathAnimating.current = false;
        latestCalculateEventsPoints.current();
    }, []);

    useEffect(() => {
        if (height < 1 || width < 1) {
            // view is not yet measured!
            return;
        }
        if (pointsInRange.length < 1) {
            // points are still empty!
            return;
        }

        let path;
        let gradientPath;

        const createGraphPathProps = {
            pointsInRange,
            range: pathRange,
            horizontalPadding,
            verticalPadding,
            canvasHeight: height,
            canvasWidth: width,
        };

        if (shouldFillGradient) {
            const { path: pathNew, gradientPath: gradientPathNew } =
                createGraphPathWithGradient(createGraphPathProps);

            path = pathNew;
            gradientPath = gradientPathNew;
        } else {
            path = createGraphPath(createGraphPathProps);
        }

        commands.set(path.toCmds());

        if (gradientPath != null) {
            const previous = gradientPaths.value;
            let from: SkPath = previous.to ?? straightLine;
            if (previous.from != null && interpolateProgress.value < 1)
                from = from.interpolate(previous.from, interpolateProgress.value) ?? from;

            if (gradientPath.isInterpolatable(from)) {
                gradientPaths.set({
                    from,
                    to: gradientPath,
                });
            } else {
                gradientPaths.set({
                    to: gradientPath,
                });
            }
        }

        const previous = paths.value;
        let from: SkPath = previous.to ?? straightLine;
        if (previous.from != null && interpolateProgress.value < 1)
            from = from.interpolate(previous.from, interpolateProgress.value) ?? from;

        if (path.isInterpolatable(from)) {
            paths.set({
                from,
                to: path,
            });
        } else {
            paths.set({
                to: path,
            });
        }

        setCommandsChanged(commandsChanged + 1);
        setEventsWithCords(null);

        isPathAnimating.current = true;
        interpolateProgress.set(0);
        interpolateProgress.set(
            withSpring(
                1,
                {
                    mass: 1,
                    stiffness: 500,
                    damping: 400,
                    velocity: 0,
                },
                () => {
                    runOnJS(handlePathAnimationEnd)();
                },
            ),
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        height,
        horizontalPadding,
        interpolateProgress,
        pathRange,
        paths,
        shouldFillGradient,
        gradientPaths,
        pointsInRange,
        range,
        straightLine,
        verticalPadding,
        width,
    ]);

    // Declared after the path effect, so it sees `isPathAnimating` set when the points change.
    // Events passed in after the animation finished would otherwise never be positioned.
    useEffect(() => {
        latestCalculateEventsPoints.current = calculateEventsPoints;
        // Before the first path is built there is no line to position the events on.
        if (commandsChanged > 0 && !isPathAnimating.current) calculateEventsPoints();
    }, [calculateEventsPoints, commandsChanged]);

    const gradientColors = useMemo(() => {
        if (enableFadeInMask) {
            return [
                `${getSixDigitHex(color)}00`,
                `${getSixDigitHex(color)}ff`,
                `${getSixDigitHex(color)}ff`,
                `${getSixDigitHex(color)}33`,
                `${getSixDigitHex(color)}33`,
            ];
        }

        return [color, color, color, `${getSixDigitHex(color)}33`, `${getSixDigitHex(color)}33`];
    }, [color, enableFadeInMask]);

    const path = useDerivedValue(() => {
        const { from, to } = paths.value;
        if (from == null || to == null) return to ?? straightLine;

        return to.interpolate(from, interpolateProgress.value) ?? to;
    });

    const gradientPath = useDerivedValue(() => {
        const { from, to } = gradientPaths.value;
        if (from == null || to == null) return to ?? straightLine;

        return to.interpolate(from, interpolateProgress.value) ?? to;
    });

    const stopPulsating = useCallback(() => {
        cancelAnimation(indicatorPulseAnimation);
        indicatorPulseAnimation.set(0);
    }, [indicatorPulseAnimation]);

    const startPulsating = useCallback(() => {
        indicatorPulseAnimation.set(
            withRepeat(
                withDelay(
                    1000,
                    withSequence(
                        withTiming(1, { duration: 1100 }),
                        withTiming(0, { duration: 0 }), // revert to 0
                        withTiming(0, { duration: 1200 }), // delay between pulses
                        withTiming(1, { duration: 1100 }),
                        withTiming(1, { duration: 2000 }), // delay after both pulses
                    ),
                ),
                -1,
            ),
        );
    }, [indicatorPulseAnimation]);

    const setFingerPoint = useCallback(
        (fingerX: number) => {
            const fingerXInRange = Math.max(fingerX - horizontalPadding, 0);

            const lastDate = pointsInRange[pointsInRange.length - 1]?.date;

            if (!lastDate) return;

            const index = Math.round(
                (fingerXInRange / getXInRange(drawingWidth, lastDate, pathRange.x)) *
                    (pointsInRange.length - 1),
            );
            const pointIndex = clamp(index, 0, pointsInRange.length - 1);

            if (pointSelectedIndex.current !== pointIndex) {
                const dataPoint = pointsInRange[pointIndex];
                pointSelectedIndex.current = pointIndex;

                if (dataPoint != null) {
                    onPointSelected?.(dataPoint);
                }
            }
        },
        [drawingWidth, horizontalPadding, onPointSelected, pathRange.x, pointsInRange],
    );

    const setFingerX = useCallback(
        (fingerX: number) => {
            'worklet';

            const y = getYForX(commands.value, fingerX);

            if (y != null) {
                circleX.set(fingerX);
                circleY.set(y);
            }

            if (isActive.value) pathEnd.set(fingerX / width);
        },
        // pathRange.x must be extra included in deps otherwise onPointSelected doesn't work, IDK why
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [circleX, circleY, isActive, pathEnd, pathRange.x, width, commands],
    );

    const setIsActive = useCallback(
        (active: boolean) => {
            indicatorRadius.set(
                withSpring(!active ? INDICATOR_RADIUS : 0, {
                    mass: 1,
                    stiffness: 1000,
                    damping: 50,
                    velocity: 0,
                }),
            );

            if (active) {
                onGestureStart?.();
                stopPulsating();
            } else {
                onGestureEnd?.();
                pointSelectedIndex.current = undefined;
                pathEnd.set(1);
                startPulsating();
            }
        },
        [indicatorRadius, onGestureEnd, onGestureStart, pathEnd, startPulsating, stopPulsating],
    );

    useAnimatedReaction(
        () => x.value,
        fingerX => {
            if (!loading && isActive.value && fingerX) {
                setFingerX(fingerX);
                runOnJS(setFingerPoint)(fingerX);
            }
        },
    );

    useAnimatedReaction(
        () => isActive.value,
        active => {
            runOnJS(setIsActive)(active);
        },
    );

    useEffect(() => {
        if (pointsInRange.length !== 0 && commands.value.length !== 0) pathEnd.set(1);
    }, [commands, pathEnd, pointsInRange.length]);

    useEffect(() => {
        if (indicatorPulsating) {
            startPulsating();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [indicatorPulsating]);

    const dashedLine = useDerivedValue(() => {
        const y = path.value?.getPoint(0).y ?? height / 2;
        const line = Skia.Path.Line(Skia.Point(0, y), Skia.Point(width, y));

        return Skia.Path.Dash(line, 2, 5, 0)!;
    });

    const axisLabelContainerStyle = {
        paddingTop: TopAxisLabel != null ? 20 : 0,
        paddingBottom: BottomAxisLabel != null ? 20 : 0,
    };

    const indicatorVisible = enableIndicator && commandsChanged > 0;

    return (
        <View {...props}>
            <GestureDetector gesture={gesture}>
                <AnimatedView style={[styles.container, axisLabelContainerStyle]}>
                    {/* Top Label (max price) */}
                    {TopAxisLabel != null && (
                        <AnimatedView style={styles.axisRow} entering={FadeInUp.delay(300)}>
                            <TopAxisLabel />
                        </AnimatedView>
                    )}

                    {/* Actual Skia Graph */}
                    <View style={styles.container} onLayout={onLayout}>
                        {/* Fix for react-native-skia's incorrect type declarations */}
                        <Canvas style={styles.svg}>
                            <Group>
                                <BlurOverlay isVisible={blurOverlay} blur={enforceIntensity} />

                                {loading || showPlaceholder ? (
                                    <LoadingLine
                                        width={width}
                                        height={height}
                                        color={loadingLineColor}
                                        isStatic={!loading}
                                    />
                                ) : (
                                    <>
                                        <Path
                                            path={dashedLine}
                                            color={loadingLineColor}
                                            style="stroke"
                                            strokeWidth={1}
                                        />
                                        <Group>
                                            <Path
                                                path={path}
                                                strokeWidth={lineThickness}
                                                style="stroke"
                                                strokeJoin="round"
                                                strokeCap="round"
                                            >
                                                <LinearGradient
                                                    start={vec(0, 0)}
                                                    end={vec(width, 0)}
                                                    colors={gradientColors}
                                                    positions={positions}
                                                />
                                            </Path>

                                            {shouldFillGradient && (
                                                <Path path={gradientPath}>
                                                    <LinearGradient
                                                        start={vec(0, 0)}
                                                        end={vec(0, height)}
                                                        colors={gradientFillColors}
                                                    />
                                                </Path>
                                            )}
                                        </Group>

                                        {SelectionDot != null && (
                                            <SelectionDot
                                                isActive={isActive}
                                                color={color}
                                                lineThickness={lineThickness}
                                                circleX={circleX}
                                                circleY={circleY}
                                            />
                                        )}

                                        {/* Render Event Component for every event. */}
                                        {EventComponent != null && eventsWithCords && (
                                            <Group>
                                                {eventsWithCords?.map((event, index) => (
                                                    <EventComponent
                                                        key={event.date.getTime()}
                                                        index={index}
                                                        isGraphActive={isActive}
                                                        fingerX={circleX}
                                                        eventX={event.x}
                                                        eventY={event.y}
                                                        color={color}
                                                        onEventHover={handleDisplayEventTooltip}
                                                        {...event.payload}
                                                    />
                                                ))}
                                            </Group>
                                        )}

                                        {indicatorVisible && (
                                            <Group>
                                                {indicatorPulsating && (
                                                    <Circle
                                                        cx={indicatorX}
                                                        cy={indicatorY}
                                                        r={indicatorPulseRadius}
                                                        opacity={indicatorPulseOpacity}
                                                        color={indicatorPulseColor}
                                                        style="fill"
                                                    />
                                                )}

                                                <Circle
                                                    cx={indicatorX}
                                                    cy={indicatorY}
                                                    r={indicatorBorderRadius}
                                                    color="#ffffff"
                                                >
                                                    <Shadow
                                                        dx={2}
                                                        dy={2}
                                                        color="rgba(0,0,0,0.2)"
                                                        blur={4}
                                                    />
                                                </Circle>
                                                <Circle
                                                    cx={indicatorX}
                                                    cy={indicatorY}
                                                    r={indicatorRadius}
                                                    color={color}
                                                />
                                            </Group>
                                        )}
                                    </>
                                )}
                            </Group>
                        </Canvas>
                    </View>

                    {/* Bottom Label (min price) */}
                    {BottomAxisLabel != null && (
                        <AnimatedView style={styles.axisRow} entering={FadeInDown.delay(300)}>
                            <BottomAxisLabel />
                        </AnimatedView>
                    )}
                </AnimatedView>
            </GestureDetector>

            {/* Tooltip displayed on hover on EventComponent. */}
            {EventTooltipComponent && eventTooltipProps && (
                <EventTooltipComponent {...eventTooltipProps} />
            )}

            {SelectionTooltip != null && <SelectionTooltip circleX={circleX} circleY={circleY} />}
        </View>
    );
}

const styles = StyleSheet.create({
    svg: {
        flex: 1,
    },
    container: {
        flex: 1,
    },
    axisRow: {
        height: 17,
    },
});
