import { stepCategories } from '#src/config/onboarding/steps';
import { type AnyStepId } from '#src/types/onboarding';
import { type IsStepUsedProps, isStepUsed } from '#src/utils/onboarding/steps';

type GetDeviceStepCountsParams = IsStepUsedProps & {
    activeStepId: AnyStepId;
};

const deviceSteps = stepCategories.flatMap(category =>
    category.id === 'device' ? category.steps : [],
);

// Plan version-gated steps by model before the first firmware installation so progress
// stays stable when the device starts reporting its firmware version.
const stepsWithoutFirmware = deviceSteps.map(step => ({
    ...step,
    supportedModels: step.supportedModels?.map(model =>
        typeof model === 'object' ? model.model : model,
    ),
}));

export const getDeviceStepCounts = (props: GetDeviceStepCountsParams) => {
    const steps = props.device?.firmware === 'none' ? stepsWithoutFirmware : deviceSteps;
    const activeIndex = steps.findIndex(step => step.id === props.activeStepId);
    let availableSteps = 0;
    let reachedSteps = 0;

    steps.forEach((step, index) => {
        if (!isStepUsed(step, props)) return;

        availableSteps++;
        if (index <= activeIndex) reachedSteps++;
    });

    return { availableSteps, reachedSteps };
};
