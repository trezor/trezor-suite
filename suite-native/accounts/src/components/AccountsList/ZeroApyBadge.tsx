import { Badge } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type ZeroApyBadgeProps = {
    isInformational?: boolean;
};

export const ZeroApyBadge = ({ isInformational = false }: ZeroApyBadgeProps) => (
    <Badge
        intent={isInformational ? 'info' : 'warning'}
        icon={isInformational ? 'info' : 'warning'}
        size="small"
        label={<Translation id="earn.zeroApyBadge" />}
    />
);
