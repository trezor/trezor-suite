import { useState } from 'react';

import { injectBluetooth, selectIsUnpairingDevice } from '@suite/bluetooth';
import { toggleConnectionModal } from '@suite/device';
import { Translation } from '@suite/intl';
import { bluetoothActions } from '@suite-common/bluetooth';
import { Banner, Column, H3, Modal, Paragraph, Spinner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

type UnpairBluetoothDeviceFromOsModalProps = {
    onFinish?: () => void;
    skipToggleModalConnection?: boolean;
};

export const UnpairBluetoothDeviceFromOsModal = ({
    onFinish,
    skipToggleModalConnection = false,
}: UnpairBluetoothDeviceFromOsModalProps) => {
    const { dispatch, bluetooth } = useServices(injectDispatch, injectBluetooth);
    const isUnpairingDevice = useSelector(selectIsUnpairingDevice);

    const [hasDeeplinkFailed, setHasDeeplinkFailed] = useState(false);

    const handleOpenBluetoothSettings = async () => {
        const result = await bluetooth.openSystemSettings('bluetooth');

        if (!result.success) {
            setHasDeeplinkFailed(true);
        }
    };

    const onCancel = () => {
        dispatch(bluetoothActions.setIsDeviceOsUnpairingRequired(false));
        // Forgetting a device in settings ends with this modal. After a wipe or a lost pairing, the
        // user is expected to connect the device again.
        if (!skipToggleModalConnection) {
            dispatch(toggleConnectionModal());
        }
        onFinish?.();
    };

    if (isUnpairingDevice) {
        return (
            <Modal>
                <Column gap={16}>
                    <H3>
                        <Translation id="TR_BLUETOOTH_UNPAIRING" />
                    </H3>
                    <Spinner size={32} isDisabled={true} />
                </Column>
            </Modal>
        );
    }

    return (
        <Modal
            onCancel={onCancel}
            intent="brand"
            bottomContent={
                <>
                    <Modal.Button
                        onClick={handleOpenBluetoothSettings}
                        data-testid="@wipe/open-bluetooth-settings"
                    >
                        <Translation id="TR_BLUETOOTH_OPEN_BLUETOOTH_SETTINGS" />
                    </Modal.Button>
                    <Modal.Button intent="neutral" priority="secondary" onClick={onCancel}>
                        <Translation id="TR_DONE_REMOVING_TREZOR_FROM_SETTINGS" />
                    </Modal.Button>
                </>
            }
        >
            <H3>
                <Translation id="TR_BLUETOOTH_REMOVE_FROM_BLUETOOTH_SETTINGS" />
            </H3>
            <Paragraph intent="neutral" priority="secondary" margin={{ top: 8 }}>
                <Translation id="TR_BLUETOOTH_REMOVE_FROM_BLUETOOTH_SETTINGS_DESCRIPTION" />
            </Paragraph>
            {hasDeeplinkFailed && (
                <Banner
                    intent="warning"
                    description={<Translation id="TR_BLUETOOTH_CANNOT_OPEN_BLUETOOTH_SETTINGS" />}
                />
            )}
        </Modal>
    );
};
