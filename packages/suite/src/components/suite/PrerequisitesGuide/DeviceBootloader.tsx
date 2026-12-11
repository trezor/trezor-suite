import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import {
    type DeviceRootState,
    selectDeviceInternalModel,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { ArrowsClockwiseIcon, TrezorBodyIcon } from '@trezor/icons';

import { TroubleshootingTips } from '#src/components/suite/troubleshooting/TroubleshootingTips';
import { getHowToGetFromBootloaderInstructionsMap } from '#src/utils/device/bootloader';

import { type TroubleshootingTipsItem } from '../troubleshooting/TroubleshootingTipsItem';
import { UpdateGoToSettingsDescription } from '../troubleshooting/tips/UpdateGoToSettingsDescription';

/* User connected the device in bootloader mode, but in order to continue it needs to be in normal mode */
export const DeviceBootloader = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceModelInternal = useSelector((state: DeviceRootState) =>
        selectDeviceInternalModel(state, selectedDeviceKey),
    );

    const tipDescription = getHowToGetFromBootloaderInstructionsMap({ deviceModelInternal });

    const tips: TroubleshootingTipsItem[] = [
        {
            key: 'device-bootloader',
            heading: <Translation id="TR_DEVICE_CONNECTED_BOOTLOADER_RECONNECT" />,
            description: tipDescription !== null ? <Translation id={tipDescription} /> : null,
            icon: TrezorBodyIcon,
        },
        {
            key: 'wipe-or-update',
            heading: <Translation id="TR_WIPE_OR_UPDATE" />,
            description: <UpdateGoToSettingsDescription />,
            icon: ArrowsClockwiseIcon,
        },
    ];

    return (
        <TroubleshootingTips
            label={<Translation id="TR_DEVICE_IN_BOOTLOADER" />}
            items={tips}
            intent="warning"
        />
    );
};
