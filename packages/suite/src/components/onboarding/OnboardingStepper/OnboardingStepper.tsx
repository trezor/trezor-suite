import { useSelector } from 'react-redux';

import { useReducedMotion } from 'framer-motion';

import {
    selectIsDeviceAuthenticityCheckEnabled,
    selectIsUnlockedBootloaderAllowed,
} from '@suite/settings';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Column } from '@trezor/components';

import { stepCategories } from '#src/config/onboarding/steps';
import {
    selectOnboardingActiveStepId,
    selectOnboardingPath,
} from '#src/selectors/onboarding/onboardingSelectors';
import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';

import { OnboardingStepperItem } from './OnboardingStepperItem';
import { getOnboardingProgress } from './getOnboardingProgress';
import { useOnboardingStepperAnimation } from './useOnboardingStepperAnimation';

const steps = stepCategories.flatMap(category =>
    category.id !== 'final' && category.labelTranslationId !== undefined
        ? [{ id: category.id, label: category.labelTranslationId }]
        : [],
);

type OnboardingStepperProps = {
    deviceKey: DeviceKey | undefined;
};

export const OnboardingStepper = ({ deviceKey }: OnboardingStepperProps) => {
    const activeStepId = useSelector(selectOnboardingActiveStepId);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const onboardingPath = useSelector(selectOnboardingPath);
    const isDeviceAuthenticityCheckEnabled = useSelector(selectIsDeviceAuthenticityCheckEnabled);
    const isUnlockedBootloaderAllowed = useSelector(selectIsUnlockedBootloaderAllowed);
    const { isSidebarCollapsed } = useResponsiveContext();
    const shouldReduceMotion = useReducedMotion() === true;
    const targetProgress = getOnboardingProgress({
        activeStepId,
        device,
        onboardingPath,
        isDeviceAuthenticityCheckEnabled,
        isUnlockedBootloaderAllowed,
    });
    const { progress, activeCategory, fillDelayMs } = useOnboardingStepperAnimation({
        progress: targetProgress,
        shouldReduceMotion,
    });

    return (
        <Column
            as="ol"
            padding={16}
            alignItems={isSidebarCollapsed ? 'center' : 'stretch'}
            data-testid="@onboarding/stepper"
        >
            {steps.map(({ id, label }, index) => (
                <OnboardingStepperItem
                    key={id}
                    id={id}
                    label={label}
                    progress={progress[id]}
                    isActive={activeCategory === id}
                    fillDelayMs={fillDelayMs}
                    isCollapsed={isSidebarCollapsed}
                    isLast={index === steps.length - 1}
                />
            ))}
        </Column>
    );
};
