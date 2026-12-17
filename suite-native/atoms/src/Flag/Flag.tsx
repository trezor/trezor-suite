import {
    type FlagSize,
    type FlagType,
    getFlagSource,
    mapSizeToBorderRadius,
    mapSizeToOutlineWidth,
} from '@suite-common/flags';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { Box } from '../Box';
import { Image } from '../Image';

const FLAG_ASPECT_RATIO = 30 / 24;

type FlagWrapperStyleProps = {
    size: FlagSize;
};

type FlagContentStyleProps = {
    borderRadius: number;
    hasBackdrop: boolean;
};

type FlagOutlineStyleProps = {
    borderRadius: number;
    outlineWidth: number;
};

export type FlagProps = {
    country: FlagType;
    size?: FlagSize;
};

const flagWrapperStyle = prepareNativeStyle<FlagWrapperStyleProps>((_, { size }) => ({
    alignItems: 'center',
    justifyContent: 'center',
    width: size,
    height: size,
    flexShrink: 0,
}));

const flagContentStyle = prepareNativeStyle<FlagContentStyleProps>(
    (utils, { borderRadius, hasBackdrop }) => ({
        width: '100%',
        aspectRatio: FLAG_ASPECT_RATIO,
        overflow: 'hidden',
        borderRadius,
        extend: {
            condition: hasBackdrop,
            style: {
                backgroundColor: utils.colors.elementFillOnDarkContrast,
            },
        },
    }),
);

const flagImageStyle = prepareNativeStyle(() => ({
    width: '100%',
    height: '100%',
}));

const flagOutlineStyle = prepareNativeStyle<FlagOutlineStyleProps>(
    (utils, { borderRadius, outlineWidth }) => ({
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        borderRadius,
        borderWidth: outlineWidth,
        borderColor: utils.colors.elementBorderNeutralSofter,
    }),
);

export const Flag = ({ country, size = 24 }: FlagProps) => {
    const { applyStyle } = useNativeStyles();
    const borderRadius = mapSizeToBorderRadius(size);
    const outlineWidth = mapSizeToOutlineWidth(size);
    const hasBackdrop = country === 'UNKNOWN';

    return (
        <Box
            accessibilityLabel={`flag-${country}`}
            accessibilityRole="image"
            style={applyStyle(flagWrapperStyle, {
                size,
            })}
            testID="@atom/flag"
        >
            <Box
                style={applyStyle(flagContentStyle, {
                    borderRadius,
                    hasBackdrop,
                })}
                testID="@atom/flag/content"
            >
                <Image
                    source={getFlagSource(country)}
                    style={applyStyle(flagImageStyle)}
                    contentFit="contain"
                />
                <Box
                    style={applyStyle(flagOutlineStyle, {
                        borderRadius,
                        outlineWidth,
                    })}
                    pointerEvents="none"
                />
            </Box>
        </Box>
    );
};
