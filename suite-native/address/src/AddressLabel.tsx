import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type SuiteSyncDataRootState, selectSuiteSyncAddressLabel } from '@suite-common/suite-sync';
import { Text, type TextProps } from '@suite-native/atoms';
import { type CombinedLabelingState, selectIsLabellingAllowed } from '@suite-native/labeling';
import type { StaticSessionId } from '@trezor/connect';

type AddressLabelProps = TextProps & {
    address: string;
    deviceStaticSessionId: StaticSessionId;
    fallback: ReactNode;
    maxLength?: number;
};

export const AddressLabel = ({
    address,
    deviceStaticSessionId,
    fallback,
    maxLength,
    ...textProps
}: AddressLabelProps) => {
    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, selectSelectedDeviceKey(state)),
    );

    const label = useSelector((state: SuiteSyncDataRootState) =>
        selectSuiteSyncAddressLabel(state, deviceStaticSessionId, address),
    );

    if (!isLabellingAllowed || label === null) {
        return fallback;
    }

    const truncatedLabel =
        maxLength && label.length > maxLength ? `${label.slice(0, maxLength)}…` : label;

    return (
        <Text numberOfLines={maxLength ? 0 : 1} {...textProps}>
            {truncatedLabel}
        </Text>
    );
};
