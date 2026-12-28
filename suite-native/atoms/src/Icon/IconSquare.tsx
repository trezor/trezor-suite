import { Icon, type IconName, type IconSize } from '@suite-native/icons';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { type Color, type NativeRadius } from '@trezor/theme';

import { Box } from '../Box';
import { Text } from '../Text';

export type IconSquareProps = {
    icon: IconName | number;
    intent?: IconSquareIntent;
    size?: IconSquareSize;
};

export const ICON_SQUARE_INTENTS = ['brand', 'neutral', 'info', 'warning', 'critical'] as const;
export type IconSquareIntent = (typeof ICON_SQUARE_INTENTS)[number];

export const ICON_SQUARE_SIZES = [20, 24, 32, 36, 40] as const;
export type IconSquareSize = (typeof ICON_SQUARE_SIZES)[number];

type IconSquareColors = {
    borderColor: Color;
    backgroundColor: Color;
    iconColor: Color;
};

const intentToColorsMap = {
    brand: {
        borderColor: 'elementBorderBrandSofter',
        backgroundColor: 'elementFillBrandSofter',
        iconColor: 'contentBrand',
    },
    neutral: {
        borderColor: 'elementBorderNeutralSofter',
        backgroundColor: 'elementFillNeutralSofter',
        iconColor: 'contentPrimary',
    },
    info: {
        borderColor: 'elementBorderInfoSofter',
        backgroundColor: 'elementFillInfoSofter',
        iconColor: 'contentInfo',
    },
    warning: {
        borderColor: 'elementBorderWarningSofter',
        backgroundColor: 'elementFillWarningSofter',
        iconColor: 'contentWarning',
    },
    critical: {
        borderColor: 'elementBorderCriticalSofter',
        backgroundColor: 'elementFillCriticalSofter',
        iconColor: 'contentCritical',
    },
} as const satisfies Record<IconSquareIntent, IconSquareColors>;

type IconSquareConfig = {
    borderRadius: NativeRadius;
    iconSize: IconSize;
};

const sizeToConfigMap = {
    20: { borderRadius: 'r6', iconSize: 'small' },
    24: { borderRadius: 'r8', iconSize: 'small' },
    32: { borderRadius: 'r10', iconSize: 'medium' },
    36: { borderRadius: 'r10', iconSize: 'mediumLarge' },
    40: { borderRadius: 'r12', iconSize: 'large' },
} as const satisfies Record<IconSquareSize, IconSquareConfig>;

const iconSquareStyle = prepareNativeStyle<{
    size: number;
    borderRadius: NativeRadius;
    borderColor: Color;
    backgroundColor: Color;
}>((utils, { size, borderRadius, borderColor, backgroundColor }) => ({
    width: size,
    aspectRatio: 1,
    borderWidth: utils.borders.widths.small,
    borderRadius: utils.borders.radii[borderRadius],
    borderColor: utils.colors[borderColor],
    backgroundColor: utils.colors[backgroundColor],
    alignItems: 'center',
    justifyContent: 'center',
}));

export const IconSquare = ({ icon, intent = 'neutral', size = 40 }: IconSquareProps) => {
    const { applyStyle } = useNativeStyles();

    const { borderColor, backgroundColor, iconColor } = intentToColorsMap[intent];
    const { borderRadius, iconSize } = sizeToConfigMap[size];

    return (
        <Box
            style={applyStyle(iconSquareStyle, {
                size,
                borderRadius,
                borderColor,
                backgroundColor,
            })}
        >
            {typeof icon === 'number' ? (
                <Text color={iconColor}>{icon}</Text>
            ) : (
                <Icon name={icon} color={iconColor} size={iconSize} />
            )}
        </Box>
    );
};
