import { Translation } from '@suite/intl';
import { Button, Column, H3, Modal, Text } from '@trezor/components';

import { useConnectionGlobalModalContext } from './context/ConnectionGlobalModalContext';
import { BluetoothDeviceList } from '../suite/bluetooth/BluetoothDeviceList';

type BluetoothInitStatusModalProps = {
    onCancel: () => void;
    onBackClick: () => void;
};

/**
 * Shown while the desktop bluetooth helper is starting, and after it failed to start. The scan flow is
 * not usable in either state: there is no client to talk to yet, and the known devices restored from
 * storage would look connectable although nothing can reach them.
 */
export const BluetoothInitStatusModal = ({
    onCancel,
    onBackClick,
}: BluetoothInitStatusModalProps) => {
    const { bluetoothInitStatus, onReScanClick } = useConnectionGlobalModalContext();

    const hasFailed = bluetoothInitStatus === 'failed';

    return (
        <Modal.Backdrop onClick={onCancel}>
            <Modal.ModalBase
                data-testid="@suite/connection-modal"
                width={400}
                onCancel={onCancel}
                onBackClick={onBackClick}
            >
                <Column alignItems="center" gap={32} overflow="hidden">
                    <H3 typographyStyle="headline-md" align="center" textWrap="balance">
                        <Translation
                            id={
                                hasFailed
                                    ? 'TR_BLUETOOTH_MODULE_START_FAILED'
                                    : 'TR_CONNECT_YOUR_TREZOR'
                            }
                        />
                    </H3>
                    {hasFailed ? (
                        <>
                            <Text align="center">
                                <Translation id="TR_BLUETOOTH_MODULE_START_FAILED_DESCRIPTION" />
                            </Text>
                            <Button intent="brand" onClick={onReScanClick}>
                                <Translation id="TR_TRY_AGAIN" />
                            </Button>
                        </>
                    ) : (
                        <BluetoothDeviceList deviceList={[]} isScanning />
                    )}
                </Column>
            </Modal.ModalBase>
        </Modal.Backdrop>
    );
};
