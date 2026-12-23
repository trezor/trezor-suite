import { Box, Center, Icon } from '@trezor/components';
import { StackSimpleFilledIcon } from '@trezor/icons';

type EvmAccountIconProps = {
    size: 20 | 24 | 32 | 40;
    variant?: 'account' | 'network';
};

const iconSizes = { 20: 12, 24: 16, 32: 20, 40: 24 } as const;

export const EvmAccountIcon = ({ size, variant = 'account' }: EvmAccountIconProps) => (
    <Box
        width={size}
        height={size}
        flex={variant === 'network' ? '0 0 auto' : undefined}
        borderRadius={variant === 'network' ? 6 : 'full'}
        backgroundColor={variant === 'network' ? 'elementFillContrast' : 'contentAccentViolet'}
    >
        <Center>
            <Icon as={StackSimpleFilledIcon} size={iconSizes[size]} color="contentPrimaryInverse" />
        </Center>
    </Box>
);
