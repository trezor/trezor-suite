import {
    type BackupDeviceParams,
    type BackupState,
    type ConfirmKey,
    backupDeviceThunk,
} from '@suite/backup';
import { selectIsDeviceLocked } from '@suite/device';
import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Badge, Column, Modal, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { PreBackupCheckboxes } from '#src/components/backup/PreBackupCheckboxes';
import { useSelector } from '#src/hooks/suite/useSelector';

import { BackupStepDescription } from './BackupStepDescription';

const canStart = (userConfirmed: ConfirmKey[], isDeviceLocked: boolean) =>
    (['has-enough-time', 'is-in-private', 'understands-what-seed-is'] as const).every(e =>
        userConfirmed.includes(e),
    ) && !isDeviceLocked;

type BackupStep1InitialProps = {
    onCancel: () => void;
    backup: BackupState;
    deviceKey: DeviceKey | undefined;
};

export const BackupStep1Initial = ({ onCancel, backup, deviceKey }: BackupStep1InitialProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isDeviceLocked = useSelector(selectIsDeviceLocked);
    const { dispatch } = useServices(injectDispatch);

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
            description={<BackupStepDescription deviceKey={deviceKey} />}
            bottomContent={
                <>
                    <Modal.Button
                        data-testid="@backup/start-button"
                        onClick={() => dispatch(backupDeviceThunk({ deviceKey, params }))}
                        isDisabled={!canStart(backup.userConfirmed, isDeviceLocked)}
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
