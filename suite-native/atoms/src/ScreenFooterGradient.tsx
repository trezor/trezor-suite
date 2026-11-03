import { LinearGradient } from 'expo-linear-gradient';

import { type NativeStyleObject, prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { hexToRgba } from '@trezor/utils';

const screenFooterGradientStyle = prepareNativeStyle(utils => ({
    width: '100%',
    height: utils.spacings.sp16,
    top: -utils.spacings.sp16,
    marginBottom: -utils.spacings.sp16,
    pointerEvents: 'none',
}));
type ScreenFooterGradientProps = {
    style?: NativeStyleObject;
};
export const ScreenFooterGradient = ({ style }: ScreenFooterGradientProps) => {
    const { applyStyle, utils } = useNativeStyles();

    // 'transparent' color does not work in context of LinearGradient on iOS, RGBA has to be used instead.
    const backgroundColor = utils.colors.surfaceFillPage;
    const transparentColor = hexToRgba(backgroundColor, 0.1);

    return (
        <LinearGradient
            dither={false}
            colors={[transparentColor, backgroundColor]}
            style={[applyStyle(screenFooterGradientStyle), style]}
        />
    );
};

const bottomEdgeStyle = prepareNativeStyle(({ spacings }) => ({
    position: 'absolute',
    top: -spacings.sp12,
    bottom: 0,
    left: 0,
    right: 0,
    pointerEvents: 'none',
}));

// Fill the measured controls and home indicator area without creating a hard edge above them.
export const ScreenBottomEdgeFade = () => {
    const { applyStyle, utils } = useNativeStyles();
    const background = utils.colors.surfaceFillPage;

    return (
        <LinearGradient
            colors={[
                // hexToRgba treats zero as an omitted alpha.
                hexToRgba(background, 0.01),
                hexToRgba(background, 0.68),
                hexToRgba(background, 0.97),
                background,
            ]}
            locations={[0, 0.4, 0.72, 1]}
            style={applyStyle(bottomEdgeStyle)}
        />
    );
};
