import { isRecoveryInProgress } from '@suite/recovery';
import { type RouterState } from '@suite/router';
import { isAdditionalShamirBackupInProgress } from '@suite-common/backup';
import { type TrezorDevice } from '@suite-common/suite-types';

import type { TransportState } from '#src/reducers/suite/suiteReducer';

type GetPrerequisiteNameParams = {
    router: RouterState;
    device?: TrezorDevice;
    transport?: TransportState;
};

export const prerequisiteTypes = [
    'no-transport',
    'device-disconnected',
    'device-disconnect-required',
    'device-used-elsewhere',
    'device-thp-locked',
    'device-unacquired',
    'device-unreadable',
    'device-unknown',
    'device-seedless',
    'device-recovery-mode',
    'multi-share-backup-in-progress',
    'device-initialize',
    'device-bootloader',
    'firmware-missing',
    'firmware-required',
    'firmware-corrupted',
    'device-busy',
    'device-rebooting',
    'device-bootloader-locked',
    'device-hard-locked',
    'device-pin-locked',
] as const;

export type PrerequisiteType = (typeof prerequisiteTypes)[number];

export const getPrerequisiteName = ({
    router,
    device,
    transport,
}: GetPrerequisiteNameParams): PrerequisiteType | null => {
    if (!router || router.app === 'unknown') return null;

    // no transport available
    if (transport && !transport.transports.length) return 'no-transport';

    if (!device) return 'device-disconnected';

    if (device.reconnectRequested) {
        return 'device-disconnect-required';
    }

    if (device.type === 'unacquired' && device?.transportSessionOwner)
        return 'device-used-elsewhere';

    if (device.status === 'busy') return 'device-busy';
    if (device.status === 'rebooting') return 'device-rebooting';
    if (device.status === 'bootloader-locked') return 'device-bootloader-locked';
    if (device.status === 'hard-locked') return 'device-hard-locked';
    // A device with features stays usable: opening a wallet asks for the PIN.
    if (device.status === 'pin-locked' && !device.features) return 'device-pin-locked';

    // Unacquired device with Trezor Host Protocol properties means
    // that the user must perform the Trezor Host Protocol paring
    if (device.status === 'thp-locked') {
        return !device.features ? 'device-thp-locked' : null;
    }

    // device features cannot be read, device is probably used in another window
    if (device.type === 'unacquired') return 'device-unacquired';

    // Webusb unreadable device (HID)
    if (device.type === 'unreadable') return 'device-unreadable';

    // device features unknown (this shouldn't happen tho)
    if (!device.features) return 'device-unknown';

    // device in seedless mode, check it before checking firmware
    // fw may be outdated but it should not be updated by suite
    if (device.mode === 'seedless') return 'device-seedless';

    // similar to initialize, there is no seed in device
    // difference is it is in recovery mode.
    // todo: this could be added to @trezor/connect to device.mode I think.
    if (isRecoveryInProgress(device.features)) {
        return 'device-recovery-mode';
    }

    if (isAdditionalShamirBackupInProgress(device.features)) {
        return 'multi-share-backup-in-progress';
    }

    // device is not initialized
    // todo: should not happen and redirect to onboarding instead?
    if (device.mode === 'initialize') return 'device-initialize';

    // device is in bootloader mode
    if (device.mode === 'bootloader') {
        if (device.features.firmware_corrupted) {
            return 'firmware-corrupted';
        }

        return device.features.firmware_present ? 'device-bootloader' : 'firmware-missing';
    }

    // Connect would refuse device calls for devices with unsupported FW, so the device is gated by a prerequisite,
    // and Suite allows only FW update. But a disconnected remembered device must be normally accessible,
    // because FW update is impossible (also gating not needed, no device calls can happen).
    if (device.firmware === 'required' && device?.connected) return 'firmware-required';

    return null;
};

const settingsAppActivePrerequisites: PrerequisiteType[] = ['device-disconnect-required'];

type IsPrerequisiteExcluded = {
    router: RouterState;
    prerequisite: PrerequisiteType | null;
};

/**
 * Check if the prerequisite should be ignored in whole suite.
 * Note that fullscreen apps may ignore another prerequisites, e.g. 'onboarding'.
 * TODO: remove the fullscreenApp logic, see Preloader
 */
export const isPrerequisiteGloballyExcluded = ({
    router,
    prerequisite,
}: IsPrerequisiteExcluded): boolean => {
    if (prerequisite === null) return true;

    if (router.app === 'earn' || router.app === 'earn-yield' || router.app === 'earn-staking') {
        return true;
    }

    // Activity (notifications) page does not depend on a connected device
    if (router.app === 'notifications') {
        return true;
    }

    if (router.app === 'refer-a-friend') {
        return true;
    }

    // Neither does the apps embedding showcase, which only renders external sites.
    if (router.app === 'apps-embedding') {
        return true;
    }

    // Prototype page comparing button designs, works without a device.
    if (router.app === 'button-prototype') {
        return true;
    }

    if (router.route?.name.startsWith('wallet-trading')) {
        return true;
    }

    if (router.app === 'settings') {
        return !settingsAppActivePrerequisites.includes(prerequisite);
    }

    return false;
};
