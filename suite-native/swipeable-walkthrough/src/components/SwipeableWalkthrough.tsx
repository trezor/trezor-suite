import { Children, type ReactNode, createContext, useRef } from 'react';
import { type ViewInstance } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { type SharedValue } from 'react-native-reanimated';

import { AnimatedBox } from '@suite-native/atoms';

import { useSwipeableWalkthroughStepHeight } from '../hooks/useSwipeableWalkthroughStepHeight';

type SwipeableWalkthroughProps = {
    children: ReactNode;
    currentStepIndex: SharedValue<number>;
};

type SwipeableWalkthroughContextProps = {
    totalSteps: number;
    currentStepIndex: SharedValue<number>;
};

export const SwipeableWalkthroughContext = createContext<SwipeableWalkthroughContextProps | null>(
    null,
);

const PAN_GESTURE_DETECTION_THRESHOLD = 50;

export const SwipeableWalkthrough = ({ children, currentStepIndex }: SwipeableWalkthroughProps) => {
    // Children.toArray drops falsy conditional children; Children.count would include them.
    const totalSteps = Children.toArray(children).length;

    const breakpointRef = useRef<ViewInstance>(null);
    const { setStepLayoutHeight } = useSwipeableWalkthroughStepHeight();
    const panGesture = Gesture.Pan().onEnd(event => {
        const { translationY } = event;
        const currentStep = currentStepIndex.get();

        if (translationY < -PAN_GESTURE_DETECTION_THRESHOLD && currentStep < totalSteps - 1) {
            currentStepIndex.set(currentStep + 1);
        } else if (translationY > PAN_GESTURE_DETECTION_THRESHOLD && currentStep > 0) {
            currentStepIndex.set(currentStep - 1);
        }
    });

    const onLayout = () => {
        breakpointRef?.current?.measure((_x, _y, _width, height) => {
            setStepLayoutHeight(height);
        });
    };

    return (
        <SwipeableWalkthroughContext.Provider value={{ totalSteps, currentStepIndex }}>
            <GestureDetector gesture={panGesture}>
                <AnimatedBox onLayout={onLayout} ref={breakpointRef} flex={1}>
                    {children}
                </AnimatedBox>
            </GestureDetector>
        </SwipeableWalkthroughContext.Provider>
    );
};
