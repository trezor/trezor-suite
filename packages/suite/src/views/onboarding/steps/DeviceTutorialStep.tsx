import { useEffect } from 'react';
import { useIntl } from 'react-intl';

import { Translation, messages } from '@suite/intl';
import { OnboardingCard } from '@suite/onboarding-components';
import {
    type DeviceRootState,
    selectDeviceButtonRequestsByPath,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { DEFAULT_FLAGSHIP_MODEL } from '@trezor/device';
import { mapTrezorModelToFilledIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { beginOnboardingTutorialThunk } from '#src/actions/onboarding/onboardingActions';
import { useSelector } from '#src/hooks/suite/useSelector';

export const DeviceTutorialStep = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const buttonRequests = useSelector(state =>
        selectDeviceButtonRequestsByPath(state, device?.path),
    );
    const { dispatch } = useServices(injectDispatch);
    const intl = useIntl();

    useEffect(() => {
        dispatch(beginOnboardingTutorialThunk());
    }, [dispatch]);

    // Cancelling before the `showDeviceTutorial` call reaches the device (and registers in Connect
    // core) is a no-op, leaving the device stuck showing the tutorial. Wait for the device to report
    // it is waiting for interaction before allowing Skip.
    const isDeviceReady = !!buttonRequests.length;

    const handleSkipClick = () =>
        TrezorConnect.cancel({ reason: intl.formatMessage(messages.TR_CANCELLED) });

    return (
        <OnboardingCard
            heading={<Translation id="TR_TREZOR_DEVICE_TUTORIAL_HEADING" />}
            description={<Translation id="TR_TREZOR_DEVICE_TUTORIAL_DESCRIPTION" />}
            device={device}
            icon={
                mapTrezorModelToFilledIcon[
                    device?.features?.internal_model || DEFAULT_FLAGSHIP_MODEL
                ]
            }
            innerActions={
                <OnboardingCard.Button
                    data-testid="@tutorial/skip-button"
                    intent="neutral"
                    priority="secondary"
                    onClick={handleSkipClick}
                    isDisabled={!isDeviceReady}
                    isLoading={!isDeviceReady}
                >
                    <Translation id="TR_SKIP" />
                </OnboardingCard.Button>
            }
            devicePrompt={<Translation id="TR_CONTINUE_ON_TREZOR" />}
            isConfirmedOnDevice
        />
    );
};
