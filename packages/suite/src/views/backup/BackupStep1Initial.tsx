import { injectDeviceBackup } from '@suite/backup';
import { Translation } from '@suite/intl';
import { Badge, Column, Modal, Paragraph } from '@trezor/components';
import { useObservable, useServices } from '@trezor/dependency-injection';

import { PreBackupCheckboxes } from '#src/components/backup/PreBackupCheckboxes';
import { useSelector } from '#src/hooks/suite/useSelector';

import { BackupStepDescription } from './BackupStepDescription';

type BackupStep1InitialProps = {
    onCancel: () => void;
};

export const BackupStep1Initial = ({ onCancel }: BackupStep1InitialProps) => {
    const { deviceBackup } = useServices(injectDeviceBackup);
    // `canStart` reads both the backup run and Redux, so re-render on changes of either.
    useObservable(deviceBackup.run, run => run.status);
    const canStartBackup = useSelector(() => deviceBackup.canStart());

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
                        onClick={() => deviceBackup.start()}
                        isDisabled={!canStartBackup}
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
