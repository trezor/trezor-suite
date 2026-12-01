import {
    type BackupDeviceParams,
    type BackupState,
    type ConfirmKey,
    injectDeviceBackup,
} from '@suite/backup';
import { Translation } from '@suite/intl';
import { selectIsDeviceLocked } from '@suite/locks';
import { selectSelectedDevice } from '@suite-common/device';
import { Badge, Column, Modal, Paragraph } from '@trezor/components';
import { useObservable, useServices } from '@trezor/dependency-injection';

import { PreBackupCheckboxes } from '#src/components/backup/PreBackupCheckboxes';
import { useSelector } from '#src/hooks/suite/useSelector';

import { BackupStepDescription } from './BackupStepDescription';

const hasConfirmedPrerequisites = (userConfirmed: ConfirmKey[]) =>
    (['has-enough-time', 'is-in-private', 'understands-what-seed-is'] as const).every(e =>
        userConfirmed.includes(e),
    );

type BackupStep1InitialProps = {
    onCancel: () => void;
    backup: BackupState;
};

export const BackupStep1Initial = ({ onCancel, backup }: BackupStep1InitialProps) => {
    const device = useSelector(selectSelectedDevice);
    const isDeviceLocked = useSelector(selectIsDeviceLocked);
    const { deviceBackup } = useServices(injectDeviceBackup);
    const canStartBackup = useObservable(deviceBackup.run, () => deviceBackup.canStart());

    const params: BackupDeviceParams =
        device?.features?.backup_type === 'Slip39_Basic' ||
        device?.features?.backup_type === 'Slip39_Basic_Extendable'
            ? {
                  group_threshold: 1,
                  groups: [{ member_count: 1, member_threshold: 1 }],
              }
            : {};

    return (
        <Modal
            onCancel={onCancel}
            intent="brand"
            data-testid="@backup"
            heading={
                <Column gap={8} alignItems="center" justifyContent="center">
                    <Badge intent="neutral" size="medium">
                        <Translation id="TR_NEW_WALLET" />
                    </Badge>
                    <Translation id="TR_CREATE_BACKUP" />
                </Column>
            }
            description={<BackupStepDescription />}
            bottomContent={
                <>
                    <Modal.Button
                        data-testid="@backup/start-button"
                        onClick={() =>
                            device && deviceBackup.start({ devicePath: device.path, params })
                        }
                        isDisabled={
                            !hasConfirmedPrerequisites(backup.userConfirmed) ||
                            isDeviceLocked ||
                            !canStartBackup
                        }
                    >
                        <Translation id="TR_CREATE_BACKUP" />
                    </Modal.Button>
                    <Modal.Button
                        onClick={() => onCancel()}
                        data-testid="@backup/close-button"
                        intent="neutral"
                        priority="secondary"
                    >
                        <Translation id="TR_CANCEL" />
                    </Modal.Button>
                </>
            }
        >
            <Paragraph
                intent="neutral"
                priority="secondary"
                typographyStyle="body-sm"
                margin={{ bottom: 24 }}
            >
                <Translation id="TR_BACKUP_SUBHEADING_1" />
            </Paragraph>
            <PreBackupCheckboxes />
        </Modal>
    );
};
