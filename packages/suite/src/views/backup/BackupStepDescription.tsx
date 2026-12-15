import { selectBackupStatus } from '@suite/backup';
import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import { isArrayMember } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';

const nonErrorBackupStatuses = ['initial', 'in-progress', 'finished'] as const;

type BackupStepDescriptionProps = {
    deviceKey: DeviceKey | undefined;
};

export const BackupStepDescription = ({ deviceKey }: BackupStepDescriptionProps) => {
    const backupStatus = useSelector(state => selectBackupStatus(state, deviceKey));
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
