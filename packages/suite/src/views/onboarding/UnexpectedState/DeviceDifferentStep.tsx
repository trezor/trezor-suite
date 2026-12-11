import { Translation } from '@suite/intl';
import { OnboardingCard } from '@suite/onboarding-components';
import { selectDeviceInternalModel, selectSelectedDeviceKey } from '@suite-common/device';
import { DEFAULT_FLAGSHIP_MODEL } from '@trezor/device';
import { mapTrezorModelToFilledIcon } from '@trezor/product-components';

import { useOnboarding } from '#src/hooks/suite/useOnboarding';
import { useSelector } from '#src/hooks/suite/useSelector';

export const DeviceDifferentStep = () => {
    const { resetOnboarding, enableOnboardingReducer } = useOnboarding();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceModelInternal = useSelector(state =>
        selectDeviceInternalModel(state, selectedDeviceKey),
    );

    return (
        <OnboardingCard
            heading={<Translation id="ONBOARDING_UNEXPECTED_DEVICE_DIFFERENT_HEADING" />}
            icon={mapTrezorModelToFilledIcon[deviceModelInternal || DEFAULT_FLAGSHIP_MODEL]}
            description={
                <>
                    <Translation id="ONBOARDING_UNEXPECTED_DEVICE_DIFFERENT_P1" />{' '}
                    <Translation id="ONBOARDING_UNEXPECTED_DEVICE_DIFFERENT_P2" />
                </>
            }
            intent="warning"
            innerActions={
                <OnboardingCard.Button
                    onClick={() => {
                        resetOnboarding();
                        enableOnboardingReducer(true);
                    }}
                    intent="warning"
                    data-testid="@onboarding/unexpected-state/is-same/start-over-button"
                >
                    <Translation id="TR_START_AGAIN" />
                </OnboardingCard.Button>
            }
        />
    );
};
