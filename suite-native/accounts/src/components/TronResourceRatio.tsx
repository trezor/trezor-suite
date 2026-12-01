import { useSelector } from 'react-redux';

import { selectIsDiscreteModeActive } from '@suite-common/discreet-mode';
import { DiscreetPlaceholder, Text, type TextProps } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type TronResourceRatioProps = {
    available: number;
    total: number;
    color?: TextProps['color'];
};

export const TronResourceRatio = ({
    available,
    total,
    color = 'contentPrimary',
}: TronResourceRatioProps) => {
    const isDiscreetMode = useSelector(selectIsDiscreteModeActive);
    const placeholder = <DiscreetPlaceholder color={color} />;

    return (
        <Text variant="body-sm" color={color}>
            <Translation
                id="earn.tron.resources.availableOfTotal"
                values={
                    isDiscreetMode
                        ? { available: placeholder, total: placeholder }
                        : { available, total }
                }
            />
        </Text>
    );
};
