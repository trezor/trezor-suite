import { type ReactNode, useState } from 'react';

import {
    useFirmwareDesktopUpdate,
    useFirmwareInstallationProgressCheck,
} from '@suite/firmware-upgrade';
import { closeModal } from '@suite/modal';
import { closeModalAppThunk } from '@suite/router';
import { ThpPairingStep } from '@suite/thp';
import {
    type DeviceRootState,
    acquireDeviceThunk,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Modal } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { ConnectionGlobalModalManager } from '#src/components/connection/ConnectionGlobalModalManager';
import { FirmwareInstallationProgressCheck } from '#src/components/firmware/ProgressCheck/FirmwareInstallationProgressCheck';
import { useSelector } from '#src/hooks/suite/useSelector';

import { StepCheckSeed } from './Steps/StepCheckSeed';
import { StepDone } from './Steps/StepDone';
import { StepError } from './Steps/StepError';
import { StepInitial } from './Steps/StepInitial';
import { StepStarted } from './Steps/StepStarted';

type FirmwareModalProps = {
    children: ReactNode;
    heading: ReactNode;
    install: () => void;
    isCustomFirmwareUploaded?: boolean;
};

export const FirmwareModal = ({
    children,
    heading,
    install,
    isCustomFirmwareUploaded,
}: FirmwareModalProps) => {
    const { resetReducer, status, setStatus, deviceWillBeWiped, error } =
        useFirmwareDesktopUpdate();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );

    const { dispatch } = useServices(injectDispatch);
    const [isChecked, setIsChecked] = useState(false);
    const { isProgressCheckDisplayed, handleDismissProgressCheck } =
        useFirmwareInstallationProgressCheck();

    // The 'started' is NOT cancellable as the FW is streamed into the device.
    // It can be canceled only via `trezorCancel`
    const isCancelable = ['initial', 'check-seed', 'done', 'error'].includes(status);

    const handleClose = () => {
        if (device?.status !== 'available') {
            dispatch(acquireDeviceThunk({ requestedDevice: device }));
        }
        dispatch(closeModal());
        dispatch(closeModalAppThunk());
        resetReducer();
    };

    const getContent = () => {
        switch (status) {
            case 'error':
                return <StepError error={error} onClose={handleClose} />;
            case 'initial':
                return (
                    <StepInitial
                        onClose={handleClose}
                        install={install}
                        setStatus={setStatus}
                        isCustomFirmwareUploaded={isCustomFirmwareUploaded}
                        modalHeading={heading}
                        deviceKey={selectedDeviceKey}
                    >
                        {children}
                    </StepInitial>
                );
            case 'check-seed':
                return (
                    <StepCheckSeed
                        resetReducer={resetReducer}
                        onClose={handleClose}
                        deviceWillBeWiped={deviceWillBeWiped}
                        setIsChecked={setIsChecked}
                        isChecked={isChecked}
                        modalHeading={heading}
                        install={install}
                        deviceKey={selectedDeviceKey}
                    />
                );
            case 'started':
                if (isProgressCheckDisplayed) {
                    return (
                        <Modal width={760}>
                            <FirmwareInstallationProgressCheck
                                handleDismiss={handleDismissProgressCheck}
                            />
                        </Modal>
                    );
                }

                return (
                    <StepStarted
                        deviceKey={selectedDeviceKey}
                        modalHeading={heading}
                        install={install}
                        onPromptClose={handleClose}
                        isCustomFirmwareUploaded={isCustomFirmwareUploaded}
                    />
                );
            case 'thp-pairing':
                return <ThpPairingStep heading={heading} />;

            case 'done':
                return (
                    <StepDone
                        deviceKey={selectedDeviceKey}
                        modalHeading={heading}
                        install={install}
                        onClose={handleClose}
                        isCustomFirmwareUploaded={isCustomFirmwareUploaded}
                    />
                );
            default:
                exhaustive(status);
        }
    };

    return (
        <Modal.Backdrop onClick={isCancelable ? handleClose : undefined}>
            <ConnectionGlobalModalManager />
            {getContent()}
        </Modal.Backdrop>
    );
};
