import { DISCREET_PLACEHOLDER } from '@suite-common/discreet-mode';

import { Discreet } from './Discreet';
import { Text, type TextProps } from '../Text';

type DiscreetPlaceholderProps = Pick<TextProps, 'color' | 'variant'>;

export const DiscreetPlaceholder = ({
    color = 'contentPrimary',
    variant = 'body-sm',
}: DiscreetPlaceholderProps) => (
    <Discreet isForcedDiscreetMode textVariant={variant}>
        <Text color={color} variant={variant}>
            {DISCREET_PLACEHOLDER}
        </Text>
    </Discreet>
);
