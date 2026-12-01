import type { Features } from '@trezor/connect';

import type { BackupRun } from './createDeviceBackup';
import type { BackupStatus } from './types';

export const getBackupStatus = (
    run: BackupRun,
    backupAvailability: Features['backup_availability'] | undefined,
): BackupStatus => {
    if (run.status === 'failed') return 'error';
    else if (backupAvailability === 'Available' || backupAvailability === 'NotAvailable')
        return 'finished';
    else if (run.status === 'in-progress') return 'in-progress';
    else return 'initial';
};
