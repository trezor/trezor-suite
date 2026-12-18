import { SUPPORTS_DEVICE_AUTHENTICITY_CHECK } from '@suite-common/device-authenticity';
import { DeviceModelInternal } from '@trezor/device-utils';
import { typedObjectEntries } from '@trezor/utils';

import * as STEP from '#src/constants/onboarding/steps';
import { type Step, type StepCategory } from '#src/types/onboarding';

const commonPrerequisites: Step['prerequisites'] = [
    'no-transport',
    'device-bootloader',
    'device-seedless',
    'device-unacquired',
    'device-pin-locked',
    'device-thp-locked',
    'device-used-elsewhere',
    'device-unknown',
    'device-unreadable',
    'device-disconnected',
];

const afterInitializePrerequisites: Step['prerequisites'] = [
    'device-initialize',
    'device-recovery-mode',
    'device-different',
];

const MODELS_SUPPORTING_DEVICE_AUTHENTICITY_CHECK = typedObjectEntries(
    SUPPORTS_DEVICE_AUTHENTICITY_CHECK,
)
    .filter(([_, doesSupport]) => doesSupport)
    .map(([model]) => model);

export const stepCategories: StepCategory[] = [
    {
        id: 'device',
        labelTranslationId: 'TR_DEVICE',
        steps: [
            {
                id: STEP.ID_SECURITY_CHECK_STEP,
                prerequisites: [
                    'device-different',
                    'no-transport',
                    'device-unacquired',
                    'device-used-elsewhere',
                    'device-unknown',
                    'device-unreadable',
                    'device-disconnected',
                ],
            },
            {
                id: STEP.ID_FIRMWARE_STEP,
                prerequisites: [
                    'no-transport',
                    'device-seedless',
                    'device-unacquired',
                    'device-pin-locked',
                    'device-unknown',
                    'device-unreadable',
                    'device-recovery-mode',
                    'device-different',
                    // Device disconnection is handled separately in Firmware components, as disconnecting the device is essential part of the fw update process
                ],
            },
            {
                id: STEP.ID_AUTHENTICATE_DEVICE_STEP,
                supportedModels: MODELS_SUPPORTING_DEVICE_AUTHENTICITY_CHECK,
                prerequisites: [...commonPrerequisites, 'device-recovery-mode', 'device-different'],
            },
            {
                id: STEP.ID_TUTORIAL_STEP,
                supportedModels: [
                    DeviceModelInternal.T2B1,
                    DeviceModelInternal.T3B1,
                    { model: DeviceModelInternal.T3T1, minFwVersion: '2.8.0' },
                    DeviceModelInternal.T3W1,
                ],
                prerequisites: [...commonPrerequisites, 'device-recovery-mode', 'device-different'],
            },
        ],
    },
    {
        id: 'wallet',
        labelTranslationId: 'TR_ONBOARDING_STEP_WALLET',
        steps: [
            {
                id: STEP.ID_CREATE_OR_RECOVER,
                path: [STEP.PATH_RECOVERY, STEP.PATH_CREATE],
                prerequisites: [...commonPrerequisites, 'device-recovery-mode', 'device-different'],
            },
            {
                id: STEP.ID_BACKUP_TYPE_STEP,
                path: [STEP.PATH_CREATE],
                prerequisites: [...commonPrerequisites, 'device-recovery-mode', 'device-different'],
            },
            {
                id: STEP.ID_RECOVERY_STEP,
                path: [STEP.PATH_RECOVERY],
                prerequisites: [
                    ...commonPrerequisites,
                    // watch out: 'device-different' cannot be used here! recovery is changing device_id
                ],
            },
            {
                id: STEP.ID_SECURITY_STEP,
                path: [STEP.PATH_RECOVERY, STEP.PATH_CREATE],
                prerequisites: [...commonPrerequisites, 'device-recovery-mode', 'device-different'],
            },
        ],
    },
    {
        id: 'pin',
        labelTranslationId: 'TR_PIN',
        steps: [
            {
                id: STEP.ID_SET_PIN_STEP,
                path: [STEP.PATH_RECOVERY, STEP.PATH_CREATE],
                prerequisites: [...commonPrerequisites, ...afterInitializePrerequisites],
            },
        ],
    },
    {
        id: 'final',
        steps: [
            {
                id: STEP.ID_FINAL_STEP,
                path: [STEP.PATH_RECOVERY, STEP.PATH_CREATE],
                prerequisites: [...commonPrerequisites, ...afterInitializePrerequisites],
            },
        ],
    },
];

// 1-based encounter order on the happy path, derived from stepCategories above.
// Sent as `stepIndex` in the onboarding/step-viewed analytics event so consumers
// can sort steps without depending on names.
const onboardingStepOrder = stepCategories.flatMap(category => category.steps.map(step => step.id));

export const getOnboardingStepIndex = (id: Step['id']): number =>
    onboardingStepOrder.indexOf(id) + 1;
