import { type Color, type TypographyStyle, nativeBorders, nativeSpacings } from '@trezor/theme';

import type {
    ButtonColorProps,
    ButtonIntent,
    ButtonPriority,
    ButtonSize,
    DeprecatedIconButtonSize,
    InverseKey,
    TextButtonSize,
} from './types';

type FilledButtonIntent = Exclude<ButtonIntent, 'neutral'>;

type ButtonColors = {
    backgroundColor: Color;
    onPressColor: Color;
    contentColor: Color;
};

const colorMapDisabled = {
    normal: 'contentDisabled',
    inverse: 'contentOnDarkDisabled',
} as const satisfies Record<InverseKey, Color>;

const colorMap = {
    normal: {
        primary: {
            brand: 'contentButtonBrandPrimary',
            neutral: 'contentPrimaryInverse',
            info: 'contentButtonInfoPrimary',
            warning: 'contentButtonWarningPrimary',
            critical: 'contentButtonCriticalPrimary',
            accentViolet: 'contentButtonAccentVioletPrimary',
        },
        secondary: {
            brand: 'contentBrand',
            neutral: 'contentNeutral',
            info: 'contentInfo',
            warning: 'contentWarning',
            critical: 'contentCritical',
            accentViolet: 'contentAccentViolet',
        },
        tertiary: {
            brand: 'contentPrimary',
            neutral: 'contentPrimary',
            info: 'contentPrimary',
            warning: 'contentPrimary',
            critical: 'contentPrimary',
            accentViolet: 'contentPrimary',
        },
    },
    inverse: {
        primary: {
            brand: 'contentOnDarkButtonBrandPrimary',
            neutral: 'contentOnDarkPrimaryInverse',
            info: 'contentOnDarkButtonInfoPrimary',
            warning: 'contentOnDarkButtonWarningPrimary',
            critical: 'contentOnDarkButtonCriticalPrimary',
            accentViolet: 'contentOnDarkButtonAccentVioletPrimary',
        },
        secondary: {
            brand: 'contentOnDarkBrand',
            neutral: 'contentOnDarkNeutral',
            info: 'contentOnDarkInfo',
            warning: 'contentOnDarkWarning',
            critical: 'contentOnDarkCritical',
            accentViolet: 'contentOnDarkAccentViolet',
        },
        tertiary: {
            brand: 'contentOnDarkPrimary',
            neutral: 'contentOnDarkPrimary',
            info: 'contentOnDarkPrimary',
            warning: 'contentOnDarkPrimary',
            critical: 'contentOnDarkPrimary',
            accentViolet: 'contentOnDarkPrimary',
        },
    },
} as const satisfies Record<InverseKey, Record<ButtonPriority, Record<ButtonIntent, Color>>>;

const backgroundMapDisabled = {
    normal: {
        primary: 'elementFillBoldDisabled',
        secondary: 'elementFillSoftDisabled',
        tertiary: 'transparent',
    },
    inverse: {
        primary: 'elementFillOnDarkBoldDisabled',
        secondary: 'elementFillOnDarkSoftDisabled',
        tertiary: 'transparent',
    },
} as const satisfies Record<InverseKey, Record<ButtonPriority, Color>>;

const backgroundMapBase = {
    normal: {
        primary: {
            brand: 'elementFillBrandBold',
            neutral: 'elementFillContrast',
            info: 'elementFillInfoBold',
            warning: 'elementFillWarningBold',
            critical: 'elementFillCriticalBold',
            accentViolet: 'elementFillAccentVioletBold',
        },
        secondary: {
            brand: 'elementFillBrandSoft',
            neutral: 'elementFillNeutralSoft',
            info: 'elementFillInfoSoft',
            warning: 'elementFillWarningSoft',
            critical: 'elementFillCriticalSoft',
            accentViolet: 'elementFillAccentVioletSoft',
        },
        tertiary: {
            brand: 'transparent',
            neutral: 'transparent',
            info: 'transparent',
            warning: 'transparent',
            critical: 'transparent',
            accentViolet: 'transparent',
        },
    },
    inverse: {
        primary: {
            brand: 'elementFillOnDarkBrandBold',
            neutral: 'elementFillOnDarkContrast',
            info: 'elementFillOnDarkInfoBold',
            warning: 'elementFillOnDarkWarningBold',
            critical: 'elementFillOnDarkCriticalBold',
            accentViolet: 'elementFillOnDarkAccentVioletBold',
        },
        secondary: {
            brand: 'elementFillOnDarkBrandSoft',
            neutral: 'elementFillOnDarkNeutralSoft',
            info: 'elementFillOnDarkInfoSoft',
            warning: 'elementFillOnDarkWarningSoft',
            critical: 'elementFillOnDarkCriticalSoft',
            accentViolet: 'elementFillOnDarkAccentVioletSoft',
        },
        tertiary: {
            brand: 'transparent',
            neutral: 'transparent',
            info: 'transparent',
            warning: 'transparent',
            critical: 'transparent',
            accentViolet: 'transparent',
        },
    },
} as const satisfies Record<InverseKey, Record<ButtonPriority, Record<ButtonIntent, Color>>>;

const backgroundMapPressed = {
    normal: {
        primary: {
            brand: 'elementFillBrandBoldPressed',
            neutral: 'elementFillContrastPressed',
            info: 'elementFillInfoBoldPressed',
            warning: 'elementFillWarningBoldPressed',
            critical: 'elementFillCriticalBoldPressed',
            accentViolet: 'elementFillAccentVioletBoldPressed',
        },
        secondary: {
            brand: 'elementFillBrandSoftPressed',
            neutral: 'elementFillNeutralSoftPressed',
            info: 'elementFillInfoSoftPressed',
            warning: 'elementFillWarningSoftPressed',
            critical: 'elementFillCriticalSoftPressed',
            accentViolet: 'elementFillAccentVioletSoftPressed',
        },
        tertiary: {
            brand: 'elementFillGhostPressed',
            neutral: 'elementFillGhostPressed',
            info: 'elementFillGhostPressed',
            warning: 'elementFillGhostPressed',
            critical: 'elementFillGhostPressed',
            accentViolet: 'elementFillGhostPressed',
        },
    },
    inverse: {
        primary: {
            brand: 'elementFillOnDarkBrandBoldPressed',
            neutral: 'elementFillOnDarkContrastPressed',
            info: 'elementFillOnDarkInfoBoldPressed',
            warning: 'elementFillOnDarkWarningBoldPressed',
            critical: 'elementFillOnDarkCriticalBoldPressed',
            accentViolet: 'elementFillOnDarkAccentVioletBoldPressed',
        },
        secondary: {
            brand: 'elementFillOnDarkBrandSoftPressed',
            neutral: 'elementFillOnDarkNeutralSoftPressed',
            info: 'elementFillOnDarkInfoSoftPressed',
            warning: 'elementFillOnDarkWarningSoftPressed',
            critical: 'elementFillOnDarkCriticalSoftPressed',
            accentViolet: 'elementFillOnDarkAccentVioletSoftPressed',
        },
        tertiary: {
            brand: 'elementFillOnDarkNeutralSofter',
            neutral: 'elementFillOnDarkNeutralSofter',
            info: 'elementFillOnDarkNeutralSofter',
            warning: 'elementFillOnDarkNeutralSofter',
            critical: 'elementFillOnDarkNeutralSofter',
            accentViolet: 'elementFillOnDarkNeutralSofter',
        },
    },
} as const satisfies Record<InverseKey, Record<ButtonPriority, Record<ButtonIntent, Color>>>;

export const buttonSizeToDimensionsMap = {
    small: {
        paddingVertical: nativeSpacings.sp6,
        paddingHorizontal: nativeSpacings.sp12,
        borderRadius: nativeBorders.radii.r8,
    },
    medium: {
        paddingVertical: nativeSpacings.sp10,
        paddingHorizontal: nativeSpacings.sp16,
        borderRadius: nativeBorders.radii.r10,
    },
    large: {
        paddingVertical: nativeSpacings.sp12,
        paddingHorizontal: nativeSpacings.sp20,
        borderRadius: nativeBorders.radii.r12,
    },
} as const satisfies Record<
    ButtonSize,
    { paddingVertical: number; paddingHorizontal: number; borderRadius: number }
>;

export const buttonGapMap = {
    small: nativeSpacings.sp2,
    medium: nativeSpacings.sp2,
    large: nativeSpacings.sp4,
} as const satisfies Record<ButtonSize, number>;

export const buttonToTextSizeMap = {
    small: 'body-sm-strong',
    medium: 'body-sm-strong',
    large: 'body-md-strong',
} as const satisfies Record<ButtonSize, TypographyStyle>;

export const buttonToIconSizeMap = {
    small: 'small',
    medium: 'medium',
    large: 'mediumLarge',
} as const;

export const iconButtonToIconSizeMap = {
    small: 'medium',
    medium: 'medium',
    large: 'mediumLarge',
} as const satisfies Record<DeprecatedIconButtonSize, (typeof buttonToIconSizeMap)[ButtonSize]>;

export const iconButtonPaddingMap = {
    small: nativeSpacings.sp8,
    medium: nativeSpacings.sp12,
    large: 14,
} as const satisfies Record<DeprecatedIconButtonSize, number>;

export const iconButtonBorderRadiusMap = {
    small: nativeBorders.radii.r8,
    medium: nativeBorders.radii.r10,
    large: nativeBorders.radii.r12,
} as const satisfies Record<DeprecatedIconButtonSize, number>;

const textButtonColorMap = {
    normal: {
        brand: 'contentBrand',
        info: 'contentInfo',
        warning: 'contentWarning',
        critical: 'contentCritical',
        accentViolet: 'contentAccentViolet',
    },
    inverse: {
        brand: 'contentOnDarkBrand',
        info: 'contentOnDarkInfo',
        warning: 'contentOnDarkWarning',
        critical: 'contentOnDarkCritical',
        accentViolet: 'contentOnDarkAccentViolet',
    },
} as const satisfies Record<InverseKey, Record<FilledButtonIntent, Color>>;

const textButtonNeutralColorMap = {
    normal: {
        primary: 'contentPrimary',
        secondary: 'contentSecondary',
        tertiary: 'contentSecondary',
    },
    inverse: {
        primary: 'contentOnDarkPrimary',
        secondary: 'contentOnDarkSecondary',
        tertiary: 'contentOnDarkSecondary',
    },
} as const satisfies Record<InverseKey, Record<ButtonPriority, Color>>;

const textButtonColorMapPressed = {
    normal: {
        brand: 'contentBrandPressed',
        info: 'contentInfoPressed',
        warning: 'contentWarningPressed',
        critical: 'contentCriticalPressed',
        accentViolet: 'contentAccentVioletPressed',
    },
    inverse: {
        brand: 'contentOnDarkBrandPressed',
        info: 'contentOnDarkInfoPressed',
        warning: 'contentOnDarkWarningPressed',
        critical: 'contentOnDarkCriticalPressed',
        accentViolet: 'contentOnDarkAccentVioletPressed',
    },
} as const satisfies Record<InverseKey, Record<FilledButtonIntent, Color>>;

const textButtonNeutralColorMapPressed = {
    normal: {
        primary: 'contentSecondaryPressed',
        secondary: 'contentNeutralPressed',
        tertiary: 'contentNeutralPressed',
    },
    inverse: {
        primary: 'contentOnDarkSecondaryPressed',
        secondary: 'contentOnDarkNeutralPressed',
        tertiary: 'contentOnDarkNeutralPressed',
    },
} as const satisfies Record<InverseKey, Record<ButtonPriority, Color>>;

const textButtonDisabledColorMap = {
    normal: 'contentDisabled',
    inverse: 'contentOnDarkDisabled',
} as const satisfies Record<InverseKey, Color>;

type ResolvedButtonColorProps = Required<ButtonColorProps>;

export const getInverseKey = (isInverse: boolean): InverseKey => (isInverse ? 'inverse' : 'normal');

export const getButtonContentColor = ({
    intent,
    priority,
    isDisabled,
    isInverse,
}: ResolvedButtonColorProps & { isDisabled: boolean }): Color => {
    const inverseKey = getInverseKey(isInverse);

    if (isDisabled) {
        return colorMapDisabled[inverseKey];
    }

    return colorMap[inverseKey][priority][intent];
};

export const getButtonBackgroundColor = ({
    intent,
    priority,
    isDisabled,
    isInverse,
}: ResolvedButtonColorProps & { isDisabled: boolean }): Color => {
    const inverseKey = getInverseKey(isInverse);

    if (isDisabled) {
        return backgroundMapDisabled[inverseKey][priority];
    }

    return backgroundMapBase[inverseKey][priority][intent];
};

export const getButtonPressedBackgroundColor = ({
    intent,
    priority,
    isDisabled,
    isInverse,
}: ResolvedButtonColorProps & { isDisabled: boolean }): Color => {
    const inverseKey = getInverseKey(isInverse);

    if (isDisabled) {
        return backgroundMapDisabled[inverseKey][priority];
    }

    return backgroundMapPressed[inverseKey][priority][intent];
};

export const getButtonColors = ({
    intent = 'brand',
    priority = 'primary',
    isDisabled,
    isInverse = false,
}: ButtonColorProps & { isDisabled: boolean }): ButtonColors => {
    const resolvedProps = { intent, priority, isInverse, isDisabled };

    return {
        backgroundColor: getButtonBackgroundColor(resolvedProps),
        onPressColor: getButtonPressedBackgroundColor(resolvedProps),
        contentColor: getButtonContentColor(resolvedProps),
    };
};

export const textButtonGapMap = {
    large: nativeSpacings.sp8,
    small: nativeSpacings.sp6,
} as const satisfies Record<TextButtonSize, number>;

export const textButtonTypographyMap = {
    large: 'body-md',
    small: 'body-sm',
} as const satisfies Record<TextButtonSize, 'body-md' | 'body-sm'>;

export const textButtonIconSizeMap = {
    large: 20,
    small: 16,
} as const satisfies Record<TextButtonSize, number>;

export const getTextButtonDisabledColor = (isInverse: boolean): Color =>
    textButtonDisabledColorMap[getInverseKey(isInverse)];

export const getTextButtonColor = ({
    intent = 'neutral',
    priority = 'primary',
    isInverse = false,
    isPressed,
}: ButtonColorProps & { isPressed: boolean }): Color => {
    const inverseKey = getInverseKey(isInverse);

    if (intent === 'neutral') {
        return isPressed
            ? textButtonNeutralColorMapPressed[inverseKey][priority]
            : textButtonNeutralColorMap[inverseKey][priority];
    }

    return isPressed
        ? textButtonColorMapPressed[inverseKey][intent]
        : textButtonColorMap[inverseKey][intent];
};
