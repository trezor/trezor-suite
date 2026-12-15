import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import { Box } from '@suite-native/atoms';
import {
    type CombinedLabelingState,
    EditableLabelLayout,
    LabelEditForm,
    selectIsLabellingAllowed,
} from '@suite-native/labeling';

type SendFormLabelEditableProps = {
    deviceKey: DeviceKey | undefined;
    label: string | null;
    onLabelChange: (label: string) => void;
};

export const SendFormLabelEditable = ({
    deviceKey,
    onLabelChange,
    label,
}: SendFormLabelEditableProps) => {
    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, deviceKey),
    );

    if (!isLabellingAllowed) return null;

    return (
        <Box alignItems="flex-end">
            <EditableLabelLayout label={label} deviceKey={deviceKey}>
                {({ onClose }) => (
                    <LabelEditForm
                        label={label}
                        onSubmit={newLabel => {
                            onLabelChange(newLabel);
                            onClose();
                        }}
                    />
                )}
            </EditableLabelLayout>
        </Box>
    );
};
