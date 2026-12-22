import { type Dispatch, type SetStateAction, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { selectShouldRouterAppSkipInteractiveDeviceChecks } from '@suite/authenticity-checks';
import type { RouterRootState } from '@suite/router';
import { selectIsDeviceAuthenticityCheckEnabled } from '@suite/settings';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import {
    getIsDeviceAuthenticityCheckSupportedAndEnabled,
    selectIsDeviceAuthenticityCheckRequired,
} from '@suite-common/device-authenticity';
import {
    type PersistentDeviceDataRootState,
    selectDeviceNeedsManualCheck,
} from '@suite-common/persistent-device-data';
import { Box, Card } from '@trezor/components';

import type { SuiteRootState } from '#src/reducers/suite/suiteReducer';
import { selectPrerequisite } from '#src/selectors/suite/suiteSelectors';

import { DeviceAuthenticityCheck } from './DeviceAuthenticityCheck';
import { ManualDeviceCheck } from './ManualDeviceCheck';

const selectAreDeviceChecksExcludedByPrerequisite = (
    state: SuiteRootState & RouterRootState & DeviceRootState,
): boolean => {
    const prerequisite = selectPrerequisite(state);
    if (prerequisite === null) return false; // no prerequisite – checks are not excluded.
    const allowedPrerequisites = ['device-initialize', 'firmware-missing'];

    return !allowedPrerequisites.includes(prerequisite);
};

/**
 * Hook that determines if the Interactive Device Checks Flow should be displayed.
 * The current step (`isAuthenticityCheckStepActive`) has to be lifted up and exposed here
 * to allow for stickiness – display it declaratively, but with persistence until user progresses the UX.
 */
export const useInteractiveDeviceChecksFlowState = () => {
    const selectedDevice = useSelector(selectSelectedDevice);
    const isDeviceAuthenticityCheckEnabled = useSelector(selectIsDeviceAuthenticityCheckEnabled);
    // `selectDeviceNeedsInteractiveDeviceChecks` is not used, because we need granular information about MDC | DAC.
    const deviceNeedsManualCheck = useSelector((state: PersistentDeviceDataRootState) =>
        selectDeviceNeedsManualCheck(state, selectedDevice),
    );
    const isDeviceAuthenticityCheckRequired = useSelector((state: PersistentDeviceDataRootState) =>
        selectIsDeviceAuthenticityCheckRequired(
            state,
            selectedDevice,
            isDeviceAuthenticityCheckEnabled,
        ),
    );
    const isDeviceAuthenticityCheckSupportedAndEnabled =
        getIsDeviceAuthenticityCheckSupportedAndEnabled({
            device: selectedDevice,
            isDeviceAuthenticityCheckEnabled,
        });
    const isSkippedRoute = useSelector(selectShouldRouterAppSkipInteractiveDeviceChecks);

    const isAnyCheckRequired = deviceNeedsManualCheck || isDeviceAuthenticityCheckRequired;

    // If the MDC has been already done, but not DAC, skip straight to DAC...
    // Fresh devices complete DAC inside onboarding. Only the standalone flow needs sticky success.
    const usesStandaloneCheck = selectedDevice?.features?.initialized === true;
    const shouldSkipMDC =
        usesStandaloneCheck && !deviceNeedsManualCheck && isDeviceAuthenticityCheckRequired;
    const [isAuthenticityCheckStepActive, setIsAuthenticityCheckStepActive] =
        useState(shouldSkipMDC);

    // ...and that needs to be rechecked if the device has changed in the meantime.
    useEffect(() => {
        if (shouldSkipMDC && !isAuthenticityCheckStepActive) setIsAuthenticityCheckStepActive(true);
    }, [shouldSkipMDC, isAuthenticityCheckStepActive]);

    // Reset to step 1 (MDC) if the device disconnects, or any other reason why it no longer supports DAC.
    // Meanwhile, MDC can be performed with device in any state.
    useEffect(() => {
        if (
            isAuthenticityCheckStepActive &&
            (!usesStandaloneCheck || !isDeviceAuthenticityCheckSupportedAndEnabled)
        ) {
            setIsAuthenticityCheckStepActive(false);
        }
    }, [
        isAuthenticityCheckStepActive,
        isDeviceAuthenticityCheckSupportedAndEnabled,
        usesStandaloneCheck,
    ]);

    const areDeviceChecksExcludedByPrerequisite = useSelector(
        selectAreDeviceChecksExcludedByPrerequisite,
    );

    // The flow is displayed (entered) when the checks are still required, but the DAC success screen is sticky,
    // so the flow shall be displayed until the user dismisses the DAC success.
    // Of course, if any of the checks fail, they are still required, so the failure screen sticks naturally.
    const isInteractiveDeviceChecksFlowDisplayed =
        (isAnyCheckRequired || isAuthenticityCheckStepActive) &&
        !isSkippedRoute &&
        !areDeviceChecksExcludedByPrerequisite;

    return {
        isInteractiveDeviceChecksFlowDisplayed,
        isAuthenticityCheckStepActive,
        setIsAuthenticityCheckStepActive,
    };
};

type InteractiveDeviceChecksFlowProps = {
    isAuthenticityCheckStepActive: boolean;
    setIsAuthenticityCheckStepActive: Dispatch<SetStateAction<boolean>>;
};

/**
 * Orchestrator component for the two interactive device checks, i.e. the checks that need to
 * prompt the user for confirmation, and can be rerun again until success. They run in this sequence:
 * 1. Manual Device check: all devices. "Failure" is always immediately reversible by user action.
 * 2. Device Authenticity check: only Trezor Safe devices. Failure is persisted, but retriable by reconnecting.
 * Intended to be used together with `useInteractiveDeviceChecksFlowState`.
 * The failure case for non-interactive checks is handled by `DeviceCompromisedScreen`.
 */
export const InteractiveDeviceChecksFlow = ({
    isAuthenticityCheckStepActive,
    setIsAuthenticityCheckStepActive,
}: InteractiveDeviceChecksFlowProps) => {
    const selectedDevice = useSelector(selectSelectedDevice);
    const isDeviceAuthenticityCheckEnabled = useSelector(selectIsDeviceAuthenticityCheckEnabled);
    const deviceNeedsManualCheck = useSelector((state: PersistentDeviceDataRootState) =>
        selectDeviceNeedsManualCheck(state, selectedDevice),
    );
    const isDeviceAuthenticityCheckRequired = useSelector((state: PersistentDeviceDataRootState) =>
        selectIsDeviceAuthenticityCheckRequired(
            state,
            selectedDevice,
            isDeviceAuthenticityCheckEnabled,
        ),
    );

    /*
     Reset the flow if device A disconnected during the flow, and device B is eligible to start from the beginning.
     Note that in case device B doesn't need any checks, then this flow is simply not rendered.
    */
    const shouldResetFlow = deviceNeedsManualCheck && isAuthenticityCheckStepActive;
    useEffect(() => {
        if (shouldResetFlow) setIsAuthenticityCheckStepActive(false);
    }, [shouldResetFlow, setIsAuthenticityCheckStepActive]);

    const handleFinishWholeFlow = () => setIsAuthenticityCheckStepActive(false);

    if (isAuthenticityCheckStepActive) {
        return (
            <Box padding={{ top: 40 }} width="100%">
                <DeviceAuthenticityCheck onSuccess={handleFinishWholeFlow} />
            </Box>
        );
    }

    const handleFinishManualDeviceCheck = () => {
        if (isDeviceAuthenticityCheckRequired) {
            setIsAuthenticityCheckStepActive(true);
        } else {
            handleFinishWholeFlow();
        }
    };

    return (
        <Card paddingType="large">
            <ManualDeviceCheck onSuccess={handleFinishManualDeviceCheck} />
        </Card>
    );
};
