import { type DeviceKey } from '@suite-common/suite-types';
import { Box } from '@trezor/components';

import { type PrerequisiteType } from '#src/utils/suite/prerequisites';

import { DeviceAcquire } from './DeviceAcquire';
import { DeviceBootloader } from './DeviceBootloader';
import { DeviceConnect } from './DeviceConnect';
import { DeviceDisconnectRequired } from './DeviceDisconnectRequired';
import { DeviceFirmwareCorrupted } from './DeviceFirmwareCorrupted';
import { DeviceInitialize } from './DeviceInitialize';
import { DeviceNoFirmware } from './DeviceNoFirmware';
import { DeviceRecoveryMode } from './DeviceRecoveryMode';
import { DeviceSeedless } from './DeviceSeedless';
import { DeviceTrezorHostProtocolPair } from './DeviceTrezorHostProtocolPair';
import { DeviceUnknown } from './DeviceUnknown';
import { DeviceUnreadable } from './DeviceUnreadable';
import { DeviceUpdateRequired } from './DeviceUpdateRequired';
import { DeviceUsedElsewhere } from './DeviceUsedElsewhere';
import { MultiShareBackupInProgress } from './MultiShareBackupInProgress';
import { NoTransport } from './NoTransport';

type BannerAndTroubleshootingProps = {
    deviceKey: DeviceKey | undefined;
    prerequisite: PrerequisiteType | null;
};

const getComponent = ({ deviceKey, prerequisite }: BannerAndTroubleshootingProps) => {
    switch (prerequisite) {
        case 'no-transport':
            return <NoTransport />;
        case 'device-disconnect-required':
            return <DeviceDisconnectRequired />;
        case 'device-disconnected':
            return <DeviceConnect />;
        case 'device-unacquired':
        case 'device-pin-locked':
            return <DeviceAcquire deviceKey={deviceKey} />;
        case 'device-thp-locked':
            return <DeviceTrezorHostProtocolPair deviceKey={deviceKey} />;
        case 'device-used-elsewhere':
            return <DeviceUsedElsewhere deviceKey={deviceKey} />;
        case 'device-unreadable':
            return <DeviceUnreadable deviceKey={deviceKey} />;
        case 'device-unknown':
            return <DeviceUnknown />;
        case 'device-seedless':
            return <DeviceSeedless />;
        case 'device-recovery-mode':
            return <DeviceRecoveryMode deviceKey={deviceKey} />;
        case 'device-initialize':
            return <DeviceInitialize />;
        case 'device-bootloader':
            return <DeviceBootloader deviceKey={deviceKey} />;
        case 'firmware-missing':
            return <DeviceNoFirmware />;
        case 'firmware-corrupted':
            return <DeviceFirmwareCorrupted />;
        case 'firmware-required':
            return <DeviceUpdateRequired />;
        case 'multi-share-backup-in-progress':
            return <MultiShareBackupInProgress />;
        default:
            return <></>;
    }
};

export const BannerAndTroubleshooting = ({
    deviceKey,
    prerequisite,
}: BannerAndTroubleshootingProps) => {
    const tipComponent = getComponent({ deviceKey, prerequisite });

    return <Box margin={{ top: 24 }}>{tipComponent}</Box>;
};
