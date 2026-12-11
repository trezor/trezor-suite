import { Translation } from '@suite/intl';
import { OnboardingCard } from '@suite/onboarding-components';
import { selectDeviceName, selectSelectedDeviceKey } from '@suite-common/device';
import { CheckIcon } from '@trezor/icons';

import { useOnboarding } from '#src/hooks/suite/useOnboarding';
import { useSelector } from '#src/hooks/suite/useSelector';

export const FinalStep = () => {
    const { goToSuite } = useOnboarding();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceName = useSelector(state => selectDeviceName(state, selectedDeviceKey));

    return (
        <OnboardingCard
            icon={CheckIcon}
            heading={<Translation id="TR_ONBOARDING_FINAL_HEADING" />}
            description={
                <Translation
                    id="TR_ONBOARDING_FINAL_DESCRIPTION"
                    values={{ deviceName: deviceName ?? 'Trezor' }}
                />
            }
            innerActions={
                <OnboardingCard.Button
                    data-testid="@onboarding/final-button"
                    onClick={() => goToSuite()}
                >
                    <Translation id="TR_ONBOARDING_FINAL_GO_TO_DASHBOARD" />
                </OnboardingCard.Button>
            }
        />
    );
};
