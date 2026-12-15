import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey, selectDevices } from '@suite-common/device';
import { type DeviceKey, type FirmwareStatus } from '@suite-common/suite-types';
import { Modal, Tooltip } from '@trezor/components';
import { unique } from '@trezor/utils';

import { updateAnalytics } from '#src/actions/onboarding/onboardingActions';
import { PrerequisitesGuide } from '#src/components/suite/PrerequisitesGuide/PrerequisitesGuide';
import { useSelector } from '#src/hooks/suite/useSelector';

type StepInitialProps = {
    onClose: () => void;
    children: ReactNode;
    setStatus: (status: FirmwareStatus | 'error') => void;
    install: () => void;
    isCustomFirmwareUploaded?: boolean;
    modalHeading: ReactNode;
    deviceKey: DeviceKey | undefined;
};

export const StepInitial = ({
    onClose,
    children,
    setStatus,
    install,
    isCustomFirmwareUploaded,
    modalHeading,
    deviceKey,
}: StepInitialProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    const devices = useSelector(selectDevices);
    const devicesConnected = devices.filter(device => device?.connected);
    const multipleDevicesConnected = unique(devicesConnected.map(d => d.path)).length > 1;
    const shouldCheckSeed = device?.mode !== 'initialize';

    if (!device?.connected || !device?.features) {
        return <PrerequisitesGuide deviceKey={device?.key} />;
    }

    const handleInstall = () => {
        install();
        updateAnalytics({ firmware: 'install' });
    };

    const isCustomFirmware = typeof isCustomFirmwareUploaded !== 'undefined';

    return (
        <Modal.ModalBase
            onCancel={onClose}
            data-testid="@firmware-modal"
            heading={modalHeading}
            bottomContent={
                <>
                    <Tooltip
                        content={<Translation id="TR_INSTALL_FW_DISABLED_MULTIPLE_DEVICES" />}
                        isActive={multipleDevicesConnected}
                    >
                        <Modal.Button
                            onClick={() =>
                                shouldCheckSeed ? setStatus('check-seed') : handleInstall()
                            }
                            data-testid="@firmware/install-button"
                            isDisabled={
                                isCustomFirmware
                                    ? !isCustomFirmwareUploaded
                                    : multipleDevicesConnected
                            }
                        >
                            <Translation id={shouldCheckSeed ? 'TR_CONTINUE' : 'TR_INSTALL'} />
                        </Modal.Button>
                    </Tooltip>
                    <Modal.Button intent="neutral" priority="secondary" onClick={onClose}>
                        <Translation id="TR_CANCEL" />
                    </Modal.Button>
                </>
            }
        >
            {children}
        </Modal.ModalBase>
    );
};
