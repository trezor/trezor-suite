import { useSelector } from 'react-redux';

import { type SuiteSyncDataRootState, selectSuiteSyncOutputLabel } from '@suite-common/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { Text, type TextProps } from '@suite-native/atoms';
import { type CombinedLabelingState, selectIsLabellingAllowed } from '@suite-native/labeling';
import type { StaticSessionId } from '@trezor/connect';

type TransactionOutputLabelProps = TextProps & {
    txId: string;
    outputIndex: string;
    deviceStaticSessionId: StaticSessionId;
    deviceKey: DeviceKey | undefined;
};

export const TransactionOutputLabel = ({
    txId,
    outputIndex,
    deviceStaticSessionId,
    deviceKey,
    ...textProps
}: TransactionOutputLabelProps) => {
    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, deviceKey),
    );

    const label = useSelector((state: SuiteSyncDataRootState) =>
        selectSuiteSyncOutputLabel(state, txId, outputIndex, deviceStaticSessionId),
    );

    if (!isLabellingAllowed || !label) {
        return null;
    }

    return (
        <Text numberOfLines={1} {...textProps}>
            {label}
        </Text>
    );
};
