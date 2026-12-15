import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import {
    type DeviceRootState,
    selectDeviceLabelOrName,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Card, Modal, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type FirmwareUpgradeNeededModalProps = {
    onClose: () => void;
    featureName: string;
    onUpdate?: () => void;
};

export const FirmwareUpgradeNeededModal = ({
    onClose,
    featureName,
    onUpdate,
}: FirmwareUpgradeNeededModalProps) => {
    const { dispatch } = useServices(injectDispatch);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceLabel = useSelector((state: DeviceRootState) =>
        selectDeviceLabelOrName(state, selectedDeviceKey),
    );

    const onClick = () => {
        if (onUpdate) {
            onUpdate();

            return;
        }
        // Update will disconnect device in the process and our Firmware Update
        // flow won't allow us to navigate back. So we just redirect the user
        // and close the modal.
        dispatch(gotoThunk({ routeName: 'firmware-index', params: { cancelable: true } }));
        onClose();
    };

    return (
        <Modal
            heading={<Translation id="TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_HEADING" />}
            onCancel={onClose}
            width={600}
            bottomContent={
                <>
                    <Modal.Button onClick={onClick} intent="info">
                        <Translation id="TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_UPGRADE" />
                    </Modal.Button>
                    <Modal.Button onClick={onClose} intent="neutral" priority="secondary">
                        <Translation id="TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_NOT_NOW" />
                    </Modal.Button>
                </>
            }
        >
            <Card paddingType="large">
                <Paragraph intent="neutral" priority="secondary">
                    <Translation
                        id="TR_FW_UPDATE_REQUIRED_MODAL_DESCRIPTION"
                        values={{ name: deviceLabel, featureName }}
                    />
                </Paragraph>
            </Card>
        </Modal>
    );
};
