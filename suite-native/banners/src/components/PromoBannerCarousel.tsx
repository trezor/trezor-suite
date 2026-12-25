import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedVStack, AnimatedView } from '@suite-native/atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const SNAP_SPRING = { damping: 20, stiffness: 200, mass: 0.5 };

const DOT_ACTIVE_WIDTH = 16;
const DOT_INACTIVE_WIDTH = 4;
const DOT_HEIGHT = 4;

const dotsRowStyle = prepareNativeStyle(utils => ({
    height: DOT_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: utils.spacings.sp4,
}));

const dotBaseStyle = prepareNativeStyle(() => ({
    height: DOT_HEIGHT,
    borderRadius: 100,
}));

const viewportStyle = prepareNativeStyle(({ spacings }) => ({
    alignSelf: 'stretch',
    // Offset the portfolio list’s sp16 padding so slides can reach both edges during a swipe.
    marginHorizontal: -spacings.sp16,
    overflow: 'hidden',
}));

// Each slide includes the leading gutter. The trailing gutter stays outside the slide.
const slideRowStyle = prepareNativeStyle(({ spacings }) => ({
    flexDirection: 'row',
    marginRight: spacings.sp16,
}));

const slideStyle = prepareNativeStyle(({ spacings }) => ({
    width: '100%',
    paddingLeft: spacings.sp16,
}));

type DotProps = {
    isActive: boolean;
};

const Dot = ({ isActive }: DotProps) => {
    const { applyStyle, utils } = useNativeStyles();

    const dotAnimatedStyle = useAnimatedStyle(() => ({
        width: withSpring(isActive ? DOT_ACTIVE_WIDTH : DOT_INACTIVE_WIDTH, SNAP_SPRING),
        backgroundColor: isActive ? utils.colors.contentNeutral : utils.colors.borderNeutral,
    }));

    return <AnimatedView style={[applyStyle(dotBaseStyle), dotAnimatedStyle]} />;
};

type CarouselDotsProps = {
    count: number;
    activeIndex: number;
};

const CarouselDots = ({ count, activeIndex }: CarouselDotsProps) => {
    const { applyStyle } = useNativeStyles();

    return (
        <View style={applyStyle(dotsRowStyle)}>
            {Array.from({ length: count }).map((_, index) => (
                <Dot key={index} isActive={index === activeIndex} />
            ))}
        </View>
    );
};

type PromoBannerCarouselProps = {
    items: ReactNode[];
};

export const PromoBannerCarousel = ({ items }: PromoBannerCarouselProps) => {
    const { applyStyle } = useNativeStyles();
    const [slotWidth, setSlotWidth] = useState(0);
    const [activeIndex, setActiveIndex] = useState(0);

    // Keep the position in slides so resizing preserves the current banner.
    const position = useSharedValue(0);
    const dragStart = useSharedValue(0);

    const count = items.length;

    useEffect(() => {
        const maxIndex = count - 1;
        if (activeIndex > maxIndex) {
            const clamped = Math.max(0, maxIndex);
            setActiveIndex(clamped);
            position.value = withSpring(clamped, SNAP_SPRING);
        }
    }, [count, activeIndex, position]);

    const handleSnapEnd = useCallback((index: number) => {
        setActiveIndex(index);
    }, []);

    const panGesture = Gesture.Pan()
        .enabled(slotWidth > 0)
        .activeOffsetX([-10, 10])
        .onBegin(() => {
            dragStart.value = position.value;
        })
        .onUpdate(e => {
            const next = dragStart.value - e.translationX / slotWidth;
            // eslint-disable-next-line react-hooks/immutability
            position.value = Math.max(0, Math.min(count - 1, next));
        })
        .onEnd(e => {
            const current = Math.round(position.value);
            let next = current;

            if (Math.abs(e.velocityX) > 300) {
                next = e.velocityX < 0 ? current + 1 : current - 1;
            }

            next = Math.max(0, Math.min(count - 1, next));
            // eslint-disable-next-line react-hooks/immutability
            position.value = withSpring(next, SNAP_SPRING);
            scheduleOnRN(handleSnapEnd, next);
        });

    const slideRowAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: -position.value * slotWidth }],
    }));

    if (count === 0) return null;

    return (
        <AnimatedVStack spacing="sp12" alignItems="center">
            <GestureDetector gesture={panGesture}>
                <View style={applyStyle(viewportStyle)}>
                    <AnimatedView
                        onLayout={event => setSlotWidth(event.nativeEvent.layout.width)}
                        style={[applyStyle(slideRowStyle), slideRowAnimatedStyle]}
                    >
                        {items.map((item, index) => (
                            <View key={index} style={applyStyle(slideStyle)}>
                                {item}
                            </View>
                        ))}
                    </AnimatedView>
                </View>
            </GestureDetector>
            {count > 1 && <CarouselDots count={count} activeIndex={activeIndex} />}
        </AnimatedVStack>
    );
};
