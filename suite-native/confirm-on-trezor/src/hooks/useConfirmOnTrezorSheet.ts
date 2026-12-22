import { useCallback, useImperativeHandle, useLayoutEffect, useMemo, useState } from 'react';
import { type LayoutChangeEvent, useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import { clamp, useSharedValue, withSpring } from 'react-native-reanimated';

import { type RouteProp, useRoute } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';

import { useBannerAwareSafeAreaInsets } from '@suite-native/atoms';
import { type SendStackParamList, type SendStackRoutes } from '@suite-native/navigation';

export type BottomSheetControlProps = {
    revealConfirmOnTrezorSheet: (onAnimationStart?: () => void) => void;
    closeSheet: () => void;
    currentHeaderHeight?: number;
};

type Props = {
    controlRef?: React.Ref<BottomSheetControlProps>;
};

type RouteProps = RouteProp<SendStackParamList, SendStackRoutes.SendOutputsReview>;

export const useConfirmOnTrezorSheet = ({ controlRef }: Props) => {
    const { params } = useRoute<RouteProps>();

    const defaultIndex = params?.initialSnapIndex ?? 2;

    const currentIndex = useSharedValue(defaultIndex);

    const inset = useBannerAwareSafeAreaInsets();
    const { height: windowHeight } = useWindowDimensions();
    const [containerHeight, setContainerHeight] = useState(windowHeight);
    const [headerHeight, setHeaderHeight] = useState(params?.prevHeaderHeight ?? 0);

    const snapPoints: [number, number, number] = useMemo(() => {
        const totalHeaderHeight = headerHeight + inset.top;

        return [containerHeight * 0.8, totalHeaderHeight, 0];
    }, [containerHeight, headerHeight, inset.top]);

    const translateY = useSharedValue(snapPoints[defaultIndex] ?? 0);
    const prevTranslationY = useSharedValue(0);

    const [isFullscreen, setIsFullscreen] = useState(!params?.initialSnapIndex);

    // A fold or a banner can move the header while the sheet is already open.
    useLayoutEffect(() => {
        translateY.set(snapPoints[currentIndex.get()] ?? 0);
    }, [currentIndex, snapPoints, translateY]);

    const snapToIndex = useCallback(
        (index: number) => {
            'worklet';
            // @ts-expect-error: noUncheckedIndexedAccess
            const targetY: number = snapPoints[index];
            translateY.set(
                withSpring(targetY, {
                    damping: 20,
                    stiffness: 180,
                    mass: 1,
                }),
            );
            currentIndex.set(index);
        },
        [snapPoints, translateY, currentIndex],
    );

    const revealConfirmOnTrezorSheet = useCallback(
        (onAnimationStart?: () => void) => {
            onAnimationStart?.();

            snapToIndex(1);
            setIsFullscreen(false);
        },
        [snapToIndex],
    );

    const closeSheet = useCallback(() => {
        snapToIndex(2);
        setIsFullscreen(true);
    }, [snapToIndex]);

    useImperativeHandle(
        controlRef,
        () => ({
            closeSheet,
            revealConfirmOnTrezorSheet,
            currentHeaderHeight: headerHeight,
        }),
        [closeSheet, headerHeight, revealConfirmOnTrezorSheet],
    );

    const toggleSheet = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const nextIndex = currentIndex.value === 0 ? 1 : 0;
        snapToIndex(nextIndex);
    };

    const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
        const { height } = event.nativeEvent.layout;
        setHeaderHeight(height);
    }, []);

    const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
        const { height } = event.nativeEvent.layout;
        setContainerHeight(height);
    }, []);

    const panGesture = Gesture.Pan()
        .enabled(!isFullscreen)
        .onStart(() => {
            prevTranslationY.set(translateY.value);
        })
        .onUpdate(e => {
            translateY.set(
                clamp(prevTranslationY.value + e.translationY, snapPoints[1], snapPoints[0]),
            );
        })
        .onEnd(e => {
            const maxVelocity = 30;
            if (Math.abs(e.velocityY) < maxVelocity) {
                snapToIndex(currentIndex.value);
            } else {
                const newIndex = e.velocityY < 0 ? 1 : 0;
                snapToIndex(newIndex);
            }
        });

    return {
        handleHeaderLayout,
        handleContainerLayout,
        revealConfirmOnTrezorSheet,
        toggleSheet,
        isFullscreen,
        snapPoints,
        translateY,
        currentIndex,
        panGesture,
        containerHeight,
        headerHeight,
        initialSnapIndex: params?.initialSnapIndex,
    };
};
