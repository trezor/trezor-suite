import { useSelector } from 'react-redux';

import { Badge } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { selectIsRegionRestricted } from '@suite-native/regions';

type ZeroApyBadgeProps = {
    isInformational?: boolean;
};

export const ZeroApyBadge = ({ isInformational = false }: ZeroApyBadgeProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    if (isRegionRestricted) return null;

    return (
        <Badge
            intent={isInformational ? 'info' : 'warning'}
            icon={isInformational ? 'info' : 'warning'}
            size="small"
            label={<Translation id="earn.zeroApyBadge" />}
        />
    );
};
