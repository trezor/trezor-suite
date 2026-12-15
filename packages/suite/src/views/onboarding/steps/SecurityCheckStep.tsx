import { useSelector } from 'react-redux';

import { selectRecoveryStatus } from '@suite/recovery';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { Card } from '@trezor/components';

import { ManualDeviceCheck } from '#src/components/suite/SecurityCheck/ManualDeviceCheck';
import { useOnboarding } from '#src/hooks/suite/useOnboarding';

export const SecurityCheckStep = () => {
    const recoveryStatus = useSelector(selectRecoveryStatus);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { goToNextStep, rerun } = useOnboarding();
    const isRecoveryInProgress = recoveryStatus === 'in-progress';

    const handleSuccess = () => {
        if (isRecoveryInProgress) {
            rerun();
        } else {
            goToNextStep();
        }
    };

    return (
        <Card paddingType="large">
            <ManualDeviceCheck deviceKey={selectedDeviceKey} onSuccess={handleSuccess} />
        </Card>
    );
};
