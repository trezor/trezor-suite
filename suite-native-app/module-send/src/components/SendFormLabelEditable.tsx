import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Box } from '@suite-native/atoms';
import {
    type CombinedLabelingState,
    EditableLabelLayout,
    LabelEditForm,
    selectIsLabellingAllowed,
} from '@suite-native/labeling';

type SendFormLabelEditableProps = {
    label: string | null;
    onLabelChange: (label: string) => void;
};

export const SendFormLabelEditable = ({ onLabelChange, label }: SendFormLabelEditableProps) => {
    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, selectSelectedDeviceKey(state)),
    );

    if (!isLabellingAllowed) return null;

    return (
        <Box alignItems="flex-end">
            <EditableLabelLayout label={label}>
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
