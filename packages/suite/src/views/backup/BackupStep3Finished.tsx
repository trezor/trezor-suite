import { type BackupState, canContinue } from '@suite/backup';
import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import { Modal, Paragraph } from '@trezor/components';

import { useOnboarding } from '#src/hooks/suite/useOnboarding';

import { BackupStepDescription } from './BackupStepDescription';
import { AfterBackupCheckboxes } from '../../components/backup/AfterBackupCheckboxes';

type BackupStep3FinishedProps = {
    onCancel: () => void;
    backup: BackupState;
    deviceKey: DeviceKey | undefined;
};

export const BackupStep3Finished = ({ onCancel, backup, deviceKey }: BackupStep3FinishedProps) => {
    const { backupMedium } = useOnboarding();
    const continueEnabled = canContinue(backup.userConfirmed);

    const isUsingNfc = backupMedium === 'nfc';

    return (
        <Modal
            onCancel={continueEnabled ? onCancel : undefined}
            intent="brand"
            data-testid="@backup"
            heading={<Translation id="TR_BACKUP_CREATED" />}
            description={<BackupStepDescription deviceKey={deviceKey} />}
            bottomContent={
                <Modal.Button
                    isDisabled={!continueEnabled}
                    onClick={onCancel}
                    data-testid="@backup/close-button"
                >
                    <Translation id="TR_CLOSE" />
                </Modal.Button>
            }
        >
            <Paragraph
                intent="neutral"
                priority="secondary"
                typographyStyle="body-sm"
                data-testid="@backup/success-message"
                margin={{ bottom: 24 }}
            >
                <Translation
                    id={isUsingNfc ? 'TR_BACKUP_FINISHED_TEXT_NFC' : 'TR_BACKUP_FINISHED_TEXT'}
                />
            </Paragraph>
            <AfterBackupCheckboxes />
        </Modal>
    );
};
