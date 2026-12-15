import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import { Modal } from '@trezor/components';

import { FirmwareInstallation } from '#src/components/firmware/FirmwareInstallation';

type StepDoneProps = {
    deviceKey: DeviceKey | undefined;
    onClose: () => void;
    install: () => void;
    isCustomFirmwareUploaded?: boolean;
    modalHeading: ReactNode;
};

export const StepDone = ({
    deviceKey,
    onClose,
    modalHeading,
    isCustomFirmwareUploaded,
    install,
}: StepDoneProps) => {
    const isCustomFirmware = typeof isCustomFirmwareUploaded !== 'undefined';

    return (
        <Modal.ModalBase
            onCancel={onClose}
            data-testid="@firmware-modal"
            heading={modalHeading}
            bottomContent={
                <Modal.Button onClick={onClose} data-testid="@firmware/continue-button">
                    <Translation id="TR_CLOSE" />
                </Modal.Button>
            }
        >
            <FirmwareInstallation
                deviceKey={deviceKey}
                install={install}
                onPromptClose={onClose}
                isCustomFirmware={isCustomFirmware}
            />
        </Modal.ModalBase>
    );
};
