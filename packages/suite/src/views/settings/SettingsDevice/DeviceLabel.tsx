import { useCallback } from 'react';

import { Form } from '@suite/form';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { ChangeDeviceLabelForm } from '#src/components/suite/ChangeDeviceLabelForm';
import { MAX_LABEL_LENGTH } from '#src/constants/suite/device';
import { useChangeDeviceLabel } from '#src/hooks/suite/useChangeDeviceLabel';

type DeviceLabelProps = {
    isDeviceLocked: boolean;
};

export const DeviceLabel = ({ isDeviceLocked }: DeviceLabelProps) => {
    const { form, handleSubmit } = useChangeDeviceLabel();

    const onSubmit = useCallback(
        (event: React.MouseEvent<HTMLButtonElement>) => {
            event.preventDefault();
            handleSubmit();
        },
        [handleSubmit],
    );

    const { formState } = form;

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.DeviceLabel}
            title={<Translation id="TR_DEVICE_SETTINGS_DEVICE_LABEL" />}
            description={
                <Translation id="TR_LABEL_REQUIREMENTS" values={{ length: MAX_LABEL_LENGTH }} />
            }
            actions={
                <Form form={form} formState={formState}>
                    <ChangeDeviceLabelForm
                        isVertical
                        isDeviceLocked={isDeviceLocked}
                        onClick={onSubmit}
                    />
                </Form>
            }
        />
    );
};
