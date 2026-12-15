import { type ReactNode, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';

import { gotoThunk, selectRouterApp } from '@suite/router';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { selectThpStep } from '@suite-common/thp';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import {
    BackupTypeStep,
    CreateOrRecoverStep,
    CreateWalletAndBackupStep,
    DeviceAuthenticityStep,
    DeviceTutorialStep,
    FinalStep,
    FirmwareStep,
    PinStep,
    RecoveryStep,
    SecurityCheckStep,
    UnexpectedState,
    onboardingSteps,
    selectCanStartOnboarding,
    startOnboardingThunk,
    useOnboarding,
} from '@trezor/suite';
import { exhaustive } from '@trezor/type-utils';

import { OnboardingLayout } from './OnboardingLayout';

type OnboardingProps = {
    sidebar: ReactNode;
};

export const Onboarding = ({ sidebar }: OnboardingProps) => {
    const { dispatch } = useServices(injectDispatch);

    const { activeStepId, isActive } = useOnboarding();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const routerApp = useSelector(selectRouterApp);
    const canStartOnboarding = useSelector(selectCanStartOnboarding);
    const thpStep = useSelector(selectThpStep);

    // This is a temporary hack until we refactor onboarding.
    // We cant include THP modals in the onboarding flow, so in this specific edge
    // we redirect user to the dashboard where onboarding starts over and picks up where it ended.
    useEffect(() => {
        if (
            activeStepId !== onboardingSteps.ID_SECURITY_CHECK_STEP &&
            activeStepId !== onboardingSteps.ID_FIRMWARE_STEP &&
            thpStep === 'ConfirmOnlyConnection'
        ) {
            dispatch(gotoThunk({ routeName: 'suite-index' }));
        }
    }, [device, thpStep, activeStepId, dispatch]);

    // Preloader resolves startup/security gates before mounting this flow.
    // Retry entry when a device prompt that blocked navigation closes.
    useEffect(() => {
        if (routerApp !== 'onboarding' || !isActive) {
            dispatch(startOnboardingThunk());
        }
    }, [dispatch, routerApp, canStartOnboarding, device?.path, device?.features, isActive]);

    const StepComponent = useMemo(() => {
        switch (activeStepId) {
            case onboardingSteps.ID_SECURITY_CHECK_STEP:
                return SecurityCheckStep;
            case onboardingSteps.ID_FIRMWARE_STEP:
                // Firmware installation
                return FirmwareStep;
            case onboardingSteps.ID_AUTHENTICATE_DEVICE_STEP:
                // Device authenticity check
                return DeviceAuthenticityStep;
            case onboardingSteps.ID_TUTORIAL_STEP:
                // Device tutorial
                return DeviceTutorialStep;
            case onboardingSteps.ID_CREATE_OR_RECOVER:
                // Selection between a new seed or seed recovery
                return CreateOrRecoverStep;
            case onboardingSteps.ID_BACKUP_TYPE_STEP:
                // Selecting a backup type
                return BackupTypeStep;
            case onboardingSteps.ID_RECOVERY_STEP:
                // b) Seed recovery
                return RecoveryStep;
            case onboardingSteps.ID_SECURITY_STEP:
                // Keep the historical "security" step ID for analytics continuity.
                return CreateWalletAndBackupStep;
            case onboardingSteps.ID_SET_PIN_STEP:
                // Pin setup
                return PinStep;
            case onboardingSteps.ID_FINAL_STEP:
                // Onboarding success
                return FinalStep;
            default:
                return exhaustive(activeStepId);
        }
    }, [activeStepId]);

    return (
        <OnboardingLayout sidebar={sidebar}>
            <UnexpectedState deviceKey={selectedDeviceKey}>
                <StepComponent />
            </UnexpectedState>
        </OnboardingLayout>
    );
};
