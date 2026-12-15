import { useSelector } from 'react-redux';

import { type SuiteSyncDataRootState, selectSuiteSyncOutputLabel } from '@suite-common/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { AddressLabel } from '@suite-native/address';
import { HStack, Text, type TextProps } from '@suite-native/atoms';
import { AddressFormatter } from '@suite-native/formatters';
import { type CombinedLabelingState, selectIsLabellingAllowed } from '@suite-native/labeling';
import { TransactionOutputLabel } from '@suite-native/transactions';
import type { StaticSessionId } from '@trezor/connect';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const ADDRESS_LABEL_MAX_LENGTH = 25;

const flexStyle = prepareNativeStyle(() => ({
    flex: 1,
}));

const LabelText = (props: TextProps) => (
    <Text variant="body-sm" color="contentSecondary" numberOfLines={1} {...props} />
);

type UtxoCoinControlLabelProps = {
    deviceKey: DeviceKey | undefined;
    address: string;
    txId: string;
    outputIndex: string;
    deviceStaticSessionId: StaticSessionId;
};

export const UtxoCoinControlLabel = ({
    deviceKey,
    address,
    txId,
    outputIndex,
    deviceStaticSessionId,
}: UtxoCoinControlLabelProps) => {
    const { applyStyle } = useNativeStyles();

    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, deviceKey),
    );

    const outputLabel = useSelector((state: SuiteSyncDataRootState) =>
        selectSuiteSyncOutputLabel(state, txId, outputIndex, deviceStaticSessionId),
    );

    const hasOutputLabel = isLabellingAllowed && !!outputLabel;

    return (
        <HStack alignItems="center">
            <AddressLabel
                address={address}
                deviceStaticSessionId={deviceStaticSessionId}
                deviceKey={deviceKey}
                variant="body-sm"
                color="contentSecondary"
                style={hasOutputLabel ? undefined : applyStyle(flexStyle)}
                maxLength={hasOutputLabel ? ADDRESS_LABEL_MAX_LENGTH : undefined}
                fallback={
                    <AddressFormatter
                        format="long"
                        value={address}
                        variant="body-sm"
                        color="contentSecondary"
                        style={applyStyle(flexStyle)}
                    />
                }
            />
            {hasOutputLabel && (
                <>
                    <LabelText>•</LabelText>
                    <TransactionOutputLabel
                        txId={txId}
                        outputIndex={outputIndex}
                        deviceStaticSessionId={deviceStaticSessionId}
                        deviceKey={deviceKey}
                        variant="body-sm"
                        color="contentSecondary"
                        style={applyStyle(flexStyle)}
                    />
                </>
            )}
        </HStack>
    );
};
