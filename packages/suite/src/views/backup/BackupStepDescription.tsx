import { getBackupStatus, injectDeviceBackup } from '@suite/backup';
import { Translation } from '@suite/intl';
import { selectSelectedDevice } from '@suite-common/device';
import { useObservable, useServices } from '@trezor/dependency-injection';
import { isArrayMember } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';

const nonErrorBackupStatuses = ['initial', 'in-progress', 'finished'] as const;

export const BackupStepDescription = () => {
    const device = useSelector(selectSelectedDevice);
    const { deviceBackup } = useServices(injectDeviceBackup);
    const backupRun = useObservable(deviceBackup.run, run => run);
    const backupStatus = getBackupStatus(backupRun, device?.features?.backup_availability);
    const currentProgressBarStep = isArrayMember(backupStatus, nonErrorBackupStatuses)
        ? nonErrorBackupStatuses.findIndex(s => s === backupStatus) + 1
        : undefined;

    return (
        currentProgressBarStep && (
            <Translation
                id="TR_STEP_OF_TOTAL"
                values={{
                    index: currentProgressBarStep,
                    total: nonErrorBackupStatuses.length,
                }}
            />
        )
    );
};
