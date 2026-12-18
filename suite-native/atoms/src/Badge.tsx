import { type ReactElement, type ReactNode } from 'react';

import { isNetworkSymbol } from '@suite-common/wallet-config';
import { Icon, type IconName, type IconSize, TokenIcon, icons } from '@suite-native/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';
import { type Color } from '@trezor/theme';

import { type BoxProps } from './Box';
import { HStack } from './Stack';
import { Text } from './Text';

export const BADGE_INTENTS = [
    'brand',
    'neutral',
    'info',
    'warning',
    'critical',
    'explore',
] as const;
export type BadgeIntent = (typeof BADGE_INTENTS)[number];

export const BADGE_SIZES = ['small', 'medium'] as const;
export type BadgeSize = (typeof BADGE_SIZES)[number];

type IconType = IconName | NetworkSymbol;
export type BadgeProps = {
    label: ReactNode;
    intent?: BadgeIntent;
    size?: BadgeSize;
    icon?: IconType | ReactElement;
} & BoxProps;

type BadgeStyle = {
    backgroundColor: Color;
    textColor: Color;
};

type BadgeStyleProps = {
    backgroundColor: Color;
    size?: BadgeSize;
};

const badgeStyle = prepareNativeStyle<BadgeStyleProps>((utils, { backgroundColor, size }) => ({
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: utils.colors[backgroundColor],
    paddingHorizontal: size === 'medium' ? utils.spacings.sp8 : utils.spacings.sp6,
    paddingVertical: utils.spacings.sp2,
    borderRadius: utils.borders.radii.round,
}));

const badgeIntentToStylePropsMap = {
    brand: {
        backgroundColor: 'elementFillBrandSoft',
        textColor: 'contentBrand',
    },
    neutral: {
        backgroundColor: 'elementFillNeutralSoft',
        textColor: 'contentSecondary',
    },
    info: {
        backgroundColor: 'elementFillInfoSoft',
        textColor: 'contentInfo',
    },
    warning: {
        backgroundColor: 'elementFillWarningSoft',
        textColor: 'contentWarning',
    },
    critical: {
        backgroundColor: 'elementFillCriticalSoft',
        textColor: 'contentCritical',
    },
    explore: {
        backgroundColor: 'elementFillAccentVioletSoft',
        textColor: 'contentAccentViolet',
    },
} as const satisfies Record<BadgeIntent, BadgeStyle>;

export const Badge = ({
    label,
    icon,
    size = 'medium',
    intent = 'neutral',
    style,
    ...boxProps
}: BadgeProps) => {
    const { applyStyle, utils } = useNativeStyles();
    const { backgroundColor, textColor } = badgeIntentToStylePropsMap[intent];

    const textVariant = size === 'medium' ? 'body-sm' : 'body-xs';
    const iconSize: IconSize = size === 'small' ? 'medium' : 'mediumLarge';

    const getCryptoIcon = (iconInput: IconType) =>
        isNetworkSymbol(iconInput) ? (
            <TokenIcon
                tokenSymbol={iconInput}
                networkSymbol={iconInput}
                size={size === 'small' ? 'extraSmall' : 'small'}
            />
        ) : null;

    const getBadgeIcon = (iconInput: IconType) =>
        iconInput in icons ? (
            <Icon name={iconInput as IconName} color={textColor} size={iconSize} />
        ) : (
            getCryptoIcon(iconInput)
        );

    return (
        <HStack
            style={[
                applyStyle(badgeStyle, {
                    backgroundColor,
                    size,
                }),
                style,
            ]}
            spacing={utils.spacings.sp4}
            {...boxProps}
        >
            {icon && (typeof icon === 'string' ? getBadgeIcon(icon) : icon)}
            <Text color={textColor} variant={textVariant} numberOfLines={1} ellipsizeMode="tail">
                {label}
            </Text>
        </HStack>
    );
};
