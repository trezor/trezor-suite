import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';

import type { BackupState } from './backupReducer';
import type { BackupStatus } from './types';

export interface BackupRootState {
    backup: BackupState;
}

export const selectBackup = (state: BackupRootState) => state.backup;

export const selectBackupStatus = (
    state: BackupRootState & DeviceRootState,
    deviceKey: DeviceKey | undefined,
): BackupStatus => {
    const backup_availability = selectDeviceByKey(state, deviceKey)?.features?.backup_availability;
    if (state.backup.error !== undefined) return 'error';
    else if (backup_availability === 'Available' || backup_availability === 'NotAvailable')
        return 'finished';
    else if (state.backup.inProgress) return 'in-progress';
    else return 'initial';
};
