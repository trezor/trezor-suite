import { type SharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { Icon, type IconColor, type IconSize } from '@suite-native/icons';

import { AnimatedBox } from './AnimatedBox';

const ANIMATION_DURATION = 200;

type AnimatedChevronProps = {
    isExpanded: boolean | SharedValue<boolean>;
    size?: IconSize;
    color?: IconColor;
};

export const AnimatedChevron = ({
    isExpanded,
    size = 'mediumLarge',
    color = 'contentTertiary',
}: AnimatedChevronProps) => {
    const animatedStyle = useAnimatedStyle(() => {
        const expanded = typeof isExpanded === 'boolean' ? isExpanded : isExpanded.value;

        return {
            transform: [
                {
                    rotate: withTiming(expanded ? '-180deg' : '0deg', {
                        duration: ANIMATION_DURATION,
                    }),
                },
            ],
        };
    });

    return (
        <AnimatedBox style={animatedStyle}>
            <Icon name="caretDown" size={size} color={color} />
        </AnimatedBox>
    );
};
