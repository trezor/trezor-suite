import { DeviceModelInternal } from '@trezor/device-utils';
import { exhaustive } from '@trezor/type-utils';

import { type AnyStepId } from '#src/types/onboarding';
import { type IsStepUsedProps } from '#src/utils/onboarding/steps';

import { getDeviceStepCounts } from './getDeviceStepCounts';

export type OnboardingProgress = {
    device: number;
    wallet: number;
    pin: number;
};

type GetOnboardingProgressParams = IsStepUsedProps & {
    activeStepId: AnyStepId;
};

export const getOnboardingProgress = (
    props: GetOnboardingProgressParams,
): OnboardingProgress | undefined => {
    const model = props.device?.features?.internal_model;
    if (!model || model === DeviceModelInternal.UNKNOWN) return;

    const { activeStepId } = props;
    switch (activeStepId) {
        case 'security-check':
        case 'firmware':
        case 'authenticate-device':
        case 'tutorial': {
            const { availableSteps, reachedSteps } = getDeviceStepCounts(props);

            return { device: reachedSteps / (availableSteps + 1), wallet: 0, pin: 0 };
        }
        case 'create-or-recover':
        case 'backup-type':
            return { device: 1, wallet: 1 / 3, pin: 0 };
        case 'security':
        case 'recovery':
            return { device: 1, wallet: 2 / 3, pin: 0 };
        case 'set-pin':
            return { device: 1, wallet: 1, pin: 1 / 2 };
        case 'final':
            return { device: 1, wallet: 1, pin: 1 };
        default:
            return exhaustive(activeStepId);
    }
};
