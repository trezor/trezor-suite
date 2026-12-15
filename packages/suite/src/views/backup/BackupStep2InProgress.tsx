import { type DeviceKey } from '@suite-common/suite-types';
import { Modal } from '@trezor/components';

import { Loading } from '#src/components/suite/Loading';

import { BackupStepDescription } from './BackupStepDescription';

type BackupStep2InProgressProps = {
    onCancel: () => void;
    deviceKey: DeviceKey | undefined;
};

export const BackupStep2InProgress = ({ onCancel, deviceKey }: BackupStep2InProgressProps) => (
    <Modal
        onCancel={onCancel}
        intent="brand"
        data-testid="@backup"
        heading={null}
        description={<BackupStepDescription deviceKey={deviceKey} />}
    >
        <Loading />
    </Modal>
);
