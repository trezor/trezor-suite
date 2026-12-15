import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type SuiteSyncDataRootState, selectSuiteSyncAddressLabel } from '@suite-common/suite-sync';
import { injectUpdateAddressLabel } from '@suite-common/suite-sync-types';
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

type AddressLabelEditableProps = {
    address: string;
    deviceStaticSessionId: StaticSessionId;
    accountDescriptor: AccountDescriptor;
    networkSymbol: NetworkSymbol;
    testID?: string;
};

export const AddressLabelEditable = ({
    address,
    deviceStaticSessionId,
    accountDescriptor,
    networkSymbol,
    testID,
}: AddressLabelEditableProps) => {
    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, selectSelectedDeviceKey(state)),
    );

    const { updateAddressLabel, dispatch } = useServices(injectUpdateAddressLabel, injectDispatch);

    const { handleSuiteSyncError } = useSuiteSyncErrorHandler();

    const label = useSelector((state: SuiteSyncDataRootState) =>
        selectSuiteSyncAddressLabel(state, deviceStaticSessionId, address),
    );

    const onSubmit = async (newLabel: string) => {
        const result = await updateAddressLabel({
            deviceStaticSessionId,
            address,
            label: newLabel,
            accountDescriptor,
            networkSymbol,
        });

        if (!result.success) {
            handleSuiteSyncError(result.error);

            return;
        }

        dispatch(featureUsed('suite-sync'));
    };

    if (!isLabellingAllowed) return null;

    return (
        <EditableLabelLayout label={label} testID={testID}>
            {({ onClose }) => (
                <LabelEditForm
                    label={label ?? ''}
                    onSubmit={newLabel => {
                        onSubmit(newLabel);
                        onClose();
                    }}
                />
            )}
        </EditableLabelLayout>
    );
};
