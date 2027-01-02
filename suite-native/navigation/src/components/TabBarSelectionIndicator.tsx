import { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { AnimatedView } from '@suite-native/atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const INDICATOR_SPRING = { damping: 20, stiffness: 200, mass: 0.6 };

const indicatorStyle = prepareNativeStyle(utils => ({
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: utils.borders.radii.round,
    backgroundColor: utils.colors.elementFillNeutralSoft,
}));

export type TabLayout = {
    x: number;
    width: number;
};

// Tabs share the row by the length of their labels, so the indicator follows the selected one.
export const TabBarSelectionIndicator = ({ x, width }: TabLayout) => {
    const { applyStyle } = useNativeStyles();

    const animatedStyle = useAnimatedStyle(() => ({
        width: withSpring(width, INDICATOR_SPRING),
        transform: [{ translateX: withSpring(x, INDICATOR_SPRING) }],
    }));

    return (
        <AnimatedView pointerEvents="none" style={[applyStyle(indicatorStyle), animatedStyle]} />
    );
};
