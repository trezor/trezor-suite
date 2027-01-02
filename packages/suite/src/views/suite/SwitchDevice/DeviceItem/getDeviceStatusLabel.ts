import { type TranslationKey } from '@suite/intl';
import { type TrezorDevice } from '@suite-common/suite-types';
import { getStatus } from '@suite-common/suite-utils';
import { type IconComponent, type IconProps } from '@trezor/components';
import {
    ArrowsClockwiseIcon,
    HourglassIcon,
    LockIcon,
    WarningCircleIcon,
    WarningIcon,
} from '@trezor/icons';
import { exhaustive } from '@trezor/type-utils';

type DeviceStatusLabel = {
    translationId: TranslationKey;
    intent: IconProps['intent'];
    icon: IconComponent;
    isLoading?: boolean;
    testId: string;
};

const attention = (
    translationId: TranslationKey,
    testId: string,
    icon: IconComponent = WarningCircleIcon,
): DeviceStatusLabel => ({ translationId, intent: 'warning', icon, testId });

/**
 * Says why a connected device can't be used yet. `null` keeps the plain Connected / Disconnected
 * text. Seedless devices keep it too: they are rare and have no wording agreed yet.
 */
export const getDeviceStatusLabel = (device: TrezorDevice): DeviceStatusLabel | null => {
    const deviceStatus = getStatus(device);

    switch (deviceStatus) {
        case 'device-pin-locked':
        case 'device-hard-locked':
        case 'device-bootloader-locked':
            return attention('TR_DEVICE_STATUS_LOCKED', 'locked', LockIcon);
        case 'device-busy':
            return attention('TR_DEVICE_STATUS_BUSY', 'busy', HourglassIcon);
        case 'device-rebooting':
            return {
                translationId: 'TR_DEVICE_STATUS_RESTARTING',
                intent: 'neutral',
                icon: ArrowsClockwiseIcon,
                isLoading: true,
                testId: 'restarting',
            };
        case 'used-in-other-window':
            return attention('TR_DEVICE_STATUS_IN_USE_ELSEWHERE', 'in-use-elsewhere');
        case 'unacquired':
            // Without an owner no other app holds the device, e.g. after a failed handshake.
            return device.transportSessionOwner
                ? attention('TR_DEVICE_STATUS_IN_USE_ELSEWHERE', 'in-use-elsewhere')
                : attention('TR_DEVICE_STATUS_NOT_READY', 'not-ready');
        // THP-locked is either not paired yet, or paired and waiting for the user's confirmation.
        case 'device-thp-locked':
        case 'was-used-in-other-window':
            return attention('TR_DEVICE_STATUS_NOT_READY', 'not-ready');
        case 'initialize':
            return attention('TR_DEVICE_STATUS_NOT_SET_UP', 'not-set-up');
        case 'bootloader':
            // Same split as the 'device-bootloader' and 'firmware-missing' prerequisites.
            return device.features?.firmware_present
                ? attention('TR_DEVICE_STATUS_BOOTLOADER_MODE', 'bootloader-mode')
                : attention('TR_DEVICE_STATUS_NOT_SET_UP', 'not-set-up');
        case 'firmware-required':
            return {
                translationId: 'TR_DEVICE_STATUS_UPDATE_REQUIRED',
                intent: 'critical',
                icon: WarningIcon,
                testId: 'update-required',
            };
        case 'firmware-corrupted':
            return {
                translationId: 'TR_DEVICE_STATUS_CORRUPT_FIRMWARE',
                intent: 'critical',
                icon: WarningIcon,
                testId: 'corrupt-firmware',
            };
        case 'unreadable':
            return attention('TR_DEVICE_STATUS_UNREADABLE', 'unreadable');

        case 'connected':
        case 'disconnected':
        case 'firmware-recommended':
        case 'unavailable':
        case 'seedless':
        case 'acquired':
        case 'unknown':
            return null;

        default:
            return exhaustive(deviceStatus);
    }
};
