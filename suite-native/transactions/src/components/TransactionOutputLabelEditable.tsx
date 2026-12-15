import { useSelector } from 'react-redux';

import { type SuiteSyncDataRootState, selectSuiteSyncOutputLabel } from '@suite-common/suite-sync';
import { injectUpdateOutputLabel } from '@suite-common/suite-sync-types';
import { type DeviceKey } from '@suite-common/suite-types';
import { isTokenTargetId } from '@suite-common/wallet-core';
import { type TxTargetId } from '@suite-common/wallet-types';
import { featureUsed } from '@suite-native/feature-feedback';
import {
    type CombinedLabelingState,
    EditableLabelLayout,
    LabelEditForm,
    selectIsLabellingAllowed,
} from '@suite-native/labeling';
import { useSuiteSyncErrorHandler } from '@suite-native/suite-sync';
import type { StaticSessionId } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

type TransactionOutputLabelEditableProps = {
    txId: string;
    txTargetId: TxTargetId;
    deviceStaticSessionId: StaticSessionId;
    deviceKey: DeviceKey | undefined;
    accountDescriptor: AccountDescriptor;
    networkSymbol: NetworkSymbol;
};

export const TransactionOutputLabelEditable = ({
    txId,
    txTargetId,
    deviceStaticSessionId,
    deviceKey,
    accountDescriptor,
    networkSymbol,
}: TransactionOutputLabelEditableProps) => {
    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, deviceKey),
    );

    const { updateOutputLabel, dispatch } = useServices(injectUpdateOutputLabel, injectDispatch);

    const { handleSuiteSyncError } = useSuiteSyncErrorHandler();
    const isTokenTxTargetId = isTokenTargetId(txTargetId);

    const label = useSelector((state: SuiteSyncDataRootState) =>
        selectSuiteSyncOutputLabel(state, txId, txTargetId, deviceStaticSessionId),
    );

    // Tokens labels wouldn't sync properly between desktop & mobile, so labeling is turned off for tokens until it's fixed.
    if (!isLabellingAllowed || isTokenTxTargetId) {
        return null;
    }

    const onSubmit = async (value: string) => {
        const result = await updateOutputLabel({
            deviceStaticSessionId,
            txId,
            txTargetId,
            label: value,
            accountDescriptor,
            networkSymbol,
        });

        if (!result.success) {
            handleSuiteSyncError(result.error);

            return;
        }

        dispatch(featureUsed('suite-sync'));
    };

    return (
        <EditableLabelLayout
            label={label}
            deviceKey={deviceKey}
            testID={`@transactions/output-label/${txId}/${txTargetId}`}
        >
            {({ onClose }) => (
                <LabelEditForm
                    label={label ?? ''}
                    onSubmit={value => {
                        onSubmit(value);
                        onClose();
                    }}
                />
            )}
        </EditableLabelLayout>
    );
};
