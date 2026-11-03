import { LinearGradient } from 'expo-linear-gradient';

import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { hexToRgba } from '@trezor/utils';

const screenBottomEdgeFadeStyle = prepareNativeStyle(({ spacings }) => ({
    position: 'absolute',
    top: -spacings.sp12,
    bottom: 0,
    left: 0,
    right: 0,
    pointerEvents: 'none',
}));

/**
 * Fills its parent, which holds floating controls and the home indicator area, without a hard
 * edge above them.
 */
export const ScreenBottomEdgeFade = () => {
    const { applyStyle, utils } = useNativeStyles();
    const backgroundColor = utils.colors.surfaceFillPage;

    return (
        <LinearGradient
            colors={[
                // LinearGradient cannot fade to 'transparent' on iOS and hexToRgba drops a zero alpha.
                hexToRgba(backgroundColor, 0.01),
                hexToRgba(backgroundColor, 0.68),
                hexToRgba(backgroundColor, 0.97),
                backgroundColor,
            ]}
            locations={[0, 0.4, 0.72, 1]}
            style={applyStyle(screenBottomEdgeFadeStyle)}
        />
    );
};
