import { useState } from 'react';

import { useFirmwareDesktopUpdate } from '@suite/firmware-upgrade';
import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';

import { FirmwareLowBatteryModal } from '#src/components/firmware/FirmwareLowBatteryModal';
import { SelectCustomFirmware } from '#src/components/firmware/SelectCustomFirmware';
import { useSelector } from '#src/hooks/suite/useSelector';

import { FirmwareModal } from './FirmwareModal';

export const FirmwareCustom = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const [firmwareBinary, setFirmwareBinary] = useState<ArrayBuffer>();
    const { firmwareUpdate, showLowBatteryModal, toggleLowBatteryModal } =
        useFirmwareDesktopUpdate();

    const installCustomFirmware = () => {
        if (firmwareBinary) {
            firmwareUpdate({ binary: firmwareBinary });
        }
    };

    if (showLowBatteryModal) {
        return <FirmwareLowBatteryModal onClose={toggleLowBatteryModal} />;
    }

    return (
        <FirmwareModal
            isCustomFirmwareUploaded={!!firmwareBinary}
            heading={<Translation id="TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_TITLE" />}
            install={installCustomFirmware}
        >
            <SelectCustomFirmware
                deviceKey={selectedDeviceKey}
                setFirmwareBinary={setFirmwareBinary}
            />
        </FirmwareModal>
    );
};
