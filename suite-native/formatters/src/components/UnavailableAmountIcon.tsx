import { HStack } from '@suite-native/atoms';
import { Icon, type IconSize } from '@suite-native/icons';
import { type NativeTypographyStyle } from '@trezor/theme';

import { EmptyAmountText } from './EmptyAmountText';

const ICON_SIZE_BY_VARIANT: Record<NativeTypographyStyle, IconSize> = {
    'headline-lg': 'extraLarge',
    'headline-md': 'large',
    'headline-sm': 'mediumLarge',
    'body-md-strong': 'medium',
    'body-md': 'medium',
    'body-sm-strong': 'medium',
    'body-sm': 'medium',
    'body-xs': 'small',
};

type UnavailableAmountIconProps = {
    variant?: NativeTypographyStyle;
    testID?: string;
};

export const UnavailableAmountIcon = ({
    variant = 'body-md',
    testID = '@formatters/unavailable-amount-icon',
}: UnavailableAmountIconProps) => (
    // Usage of EmptyAmountText ensures the correct line height.
    <HStack alignItems="center" spacing={0} testID={testID}>
        <EmptyAmountText variant={variant} />
        <Icon name="warning" color="contentWarning" size={ICON_SIZE_BY_VARIANT[variant]} />
    </HStack>
);
