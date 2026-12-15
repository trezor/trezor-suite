import { type JSX } from 'react';
import { useSelector } from 'react-redux';

import { type RouterRootState, selectRouterApp } from '@suite/router';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectThpStep } from '@suite-common/thp';

import { ThpPairingStep } from '#src/components/onboarding/ThpPairingStep/ThpPairingStep';
import { ID_BACKUP_TYPE_STEP, ID_CREATE_OR_RECOVER } from '#src/constants/onboarding/steps';
import { useOnboarding } from '#src/hooks/suite/useOnboarding';
import { type SuiteRootState } from '#src/reducers/suite/suiteReducer';
import { selectPrerequisite } from '#src/selectors/suite/suiteSelectors';

import { DeviceDifferentStep } from './DeviceDifferentStep';
import { DeviceDisconnectedStep } from './DeviceDisconnectedStep';
import { ShowPinMatrixStep } from './ShowPinMatrixStep';

type UnexpectedStateProps = {
    children: JSX.Element;
    deviceKey: DeviceKey | undefined;
};

/**
 * This component handles unexpected device states across various steps in the onboarding.
 */
export const UnexpectedState = ({ children, deviceKey }: UnexpectedStateProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const prerequisite = useSelector((state: SuiteRootState & RouterRootState & DeviceRootState) =>
        selectPrerequisite(state, device?.key),
    );
    const thpStep = useSelector(selectThpStep);
    const isOnboardingRoute = useSelector(selectRouterApp) === 'onboarding';

    const { isActive, prevDeviceId, activeStep, activeStepId, activeStepCategory, showPinMatrix } =
        useOnboarding();

    if (!isActive || !isOnboardingRoute) {
        return <DeviceDisconnectedStep deviceKey={device?.key} />;
    }

    // After the PIN is set it may happen that it takes too long for an user to finish the onboarding process.
    // Then the device will get auto locked and requests to show a PIN matrix next before changing its setting.
    // (which could happen on Final step where we set device name and homescreen)
    if (activeStepId !== 'set-pin' && showPinMatrix) {
        return <ShowPinMatrixStep deviceKey={deviceKey} />;
    }

    const isDeviceDifferent = prevDeviceId && device?.id && prevDeviceId !== device.id;
    // The selected device can only become initialized during wallet creation or recovery.
    const isInitializedBeforeWalletSetup =
        device?.connected &&
        device.features?.initialized &&
        (activeStepCategory?.id === 'device' ||
            activeStepId === ID_CREATE_OR_RECOVER ||
            activeStepId === ID_BACKUP_TYPE_STEP);
    if (
        isInitializedBeforeWalletSetup ||
        (activeStep?.prerequisites?.includes('device-different') && isDeviceDifferent)
    ) {
        return <DeviceDifferentStep deviceKey={device?.key} />;
    }

    // otherwise handle common prerequisite which are determined and passed as prop from Preloader component
    if (prerequisite && activeStep?.prerequisites?.includes(prerequisite)) {
        // ThpPairingStep renders default view. we want to show it only if thpStep is set
        if (thpStep && prerequisite === 'device-thp-locked') {
            return <ThpPairingStep deviceKey={deviceKey} />;
        }

        return <DeviceDisconnectedStep deviceKey={device?.key} />;
    }

    return children;
};
