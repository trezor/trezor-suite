import { useRef } from 'react';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectThpStep } from '@suite-common/thp';

import { useSelector } from '#src/hooks/suite/useSelector';
import { DeviceDisconnectedStep } from '#src/views/onboarding/UnexpectedState/DeviceDisconnectedStep';

import { ThpCodeEntryStep } from './ThpCodeEntryStep';
import { ThpCodeInvalidStep } from './ThpCodeInvalidStep';
import { ThpPairingConfirmStep } from './ThpPairingConfirmStep';
import { ThpPairingStartStep } from './ThpPairingStartStep';

// reflection of suite/thp/src/firmware/ThpPairingStep.tsx
type ThpPairingStepProps = {
    deviceKey: DeviceKey | undefined;
};

export const ThpPairingStep = ({ deviceKey }: ThpPairingStepProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const thpStep = useSelector(selectThpStep);
    const prevStepRef = useRef(thpStep);
    if (thpStep) {
        prevStepRef.current = thpStep;
    }

    if (!device?.connected) {
        return <DeviceDisconnectedStep deviceKey={device?.key} />;
    }

    // render thpState if set or last known step. fallback to ThpPairingStartStep with loader
    const step = thpStep ?? prevStepRef.current;
    switch (step) {
        case 'BeforeConnectionInfo':
            return <ThpPairingStartStep />;
        case 'ConfirmOnlyConnection':
        case 'ConfirmConnectionBeforePairing':
            return <ThpPairingConfirmStep device={device} />;
        case 'CodeEntry':
            return <ThpCodeEntryStep />;
        case 'CodeInvalid':
            return <ThpCodeInvalidStep />;

        default:
            return <ThpPairingStartStep isLoading />;
    }
};
