import { useSelector } from 'react-redux';

import { selectRecoveryStatus } from '@suite/recovery';
import { Card } from '@trezor/components';

import { DeviceVisualCheck } from '#src/components/suite/SecurityCheck/DeviceVisualCheck';
import { useOnboarding } from '#src/hooks/suite/useOnboarding';

export const SecurityCheckStep = () => {
    const recoveryStatus = useSelector(selectRecoveryStatus);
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
            <DeviceVisualCheck onSuccess={handleSuccess} />
        </Card>
    );
};
