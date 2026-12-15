import { selectSelectedDeviceKey } from '@suite-common/device';

import { DeviceAuthenticityCheck } from '#src/components/suite/SecurityCheck/DeviceAuthenticityCheck';
import { useOnboarding } from '#src/hooks/suite/useOnboarding';
import { useSelector } from '#src/hooks/suite/useSelector';

export const DeviceAuthenticityStep = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { goToNextStep } = useOnboarding();

    return (
        <DeviceAuthenticityCheck deviceKey={selectedDeviceKey} onSuccess={() => goToNextStep()} />
    );
};
