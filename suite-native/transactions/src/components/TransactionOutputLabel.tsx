import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type SuiteSyncDataRootState, selectSuiteSyncOutputLabel } from '@suite-common/suite-sync';
import { Text, type TextProps } from '@suite-native/atoms';
import { type CombinedLabelingState, selectIsLabellingAllowed } from '@suite-native/labeling';
import type { StaticSessionId } from '@trezor/connect';

type TransactionOutputLabelProps = TextProps & {
    txId: string;
    outputIndex: string;
    deviceStaticSessionId: StaticSessionId;
};

export const TransactionOutputLabel = ({
    txId,
    outputIndex,
    deviceStaticSessionId,
    ...textProps
}: TransactionOutputLabelProps) => {
    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, selectSelectedDeviceKey(state)),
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
