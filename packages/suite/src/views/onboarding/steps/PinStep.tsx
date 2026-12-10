import { useEffect, useState } from 'react';

import { Translation } from '@suite/intl';
import { selectModal, selectModalRequestId } from '@suite/modal';
import { OnboardingCard } from '@suite/onboarding-components';
import { selectDeviceButtonRequestsByPath, selectSelectedDevice } from '@suite-common/device';
import { Button, Column } from '@trezor/components';
import TrezorConnect, { UI_RESPONSE } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { LockKeyIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { changePinThunk } from '#src/actions/settings/deviceSettingsActions';
import { SkipStepConfirmation } from '#src/components/onboarding/SkipStepConfirmation';
import { PinMatrix } from '#src/components/suite/PinMatrix/PinMatrix';
import { useOnboarding } from '#src/hooks/suite/useOnboarding';
import { useSelector } from '#src/hooks/suite/useSelector';

export const PinStep = () => {
    const [showSkipConfirmation, setShowSkipConfirmation] = useState(false);
    const [status, setStatus] = useState<'initial' | 'enter-pin' | 'repeat-pin' | 'success'>(
        'initial',
    );
    const [pin, setPin] = useState('');
    const device = useSelector(selectSelectedDevice);
    const buttonRequests = useSelector(state =>
        selectDeviceButtonRequestsByPath(state, device?.path),
    );
    const modal = useSelector(selectModal);
    const requestId = useSelector(selectModalRequestId);
    const { dispatch } = useServices(injectDispatch);

    const { goToNextStep, showPinMatrix, updateAnalytics } = useOnboarding();

    const setPinAndSkipSuccessToast = () => dispatch(changePinThunk({}, true));
    const onTryAgain = () => {
        setStatus('initial');
        setPinAndSkipSuccessToast();
    };
    const createPin = () => {
        setPinAndSkipSuccessToast();
        updateAnalytics({ pin: 'create' });
    };
    const skipPin = () => {
        setShowSkipConfirmation(true);
        updateAnalytics({ pin: 'skip' });
    };

    const handlePinSubmit = () => {
        TrezorConnect.uiResponse({ type: UI_RESPONSE.RECEIVE_PIN, payload: pin, requestId });

        setPin('');
    };

    useEffect(() => {
        // This is where we detect requests from a device, figure out whether the PIN functionality got enabled,
        // and set a status of the setup process accordingly
        if (device?.features) {
            // enter-pin and repeat-pin" states are set only while working with T1B1 (T2T1 sends different request ButtonRequest_PinEntry and everything is done in touchscreen).
            // They are used to show better context-aware UI/texts (Right now it only changes a header from "Set a new PIN" to "Confirm PIN").
            // As the whole process on T2T1 is done via touchscreen we don't really need to track anything besides 'initial' and 'success' states.
            const codes = buttonRequests.map(r => r.code);
            if (codes.includes('PinMatrixRequestType_NewFirst')) {
                if (codes.includes('PinMatrixRequestType_NewSecond')) {
                    setStatus('repeat-pin');
                } else {
                    setStatus('enter-pin');
                }
            }

            if (device?.features.pin_protection) {
                setStatus('success');
                goToNextStep();
            }
        }
    }, [device, buttonRequests, goToNextStep]);

    if (!device?.features) {
        return null;
    }

    const showPinMismatch =
        modal.context === '@modal/context-user' && modal.payload.type === 'pin-mismatch'; // Set to true by T1B1 when user fails to enter same pin, not used at all with T2T1

    // First button request that will pop out of the device is "ButtonRequest_ProtectCall" (T1B1) or "ButtonRequest_Other", requesting us to confirm enabling PIN
    // buttonRequests will be cleared on cancelling the confirmation prompt on the device, turning this condition to false.
    const showConfirmationPrompt = buttonRequests.find(
        b => b.code === 'ButtonRequest_Other' || b.code === 'ButtonRequest_ProtectCall',
    );

    if (showPinMismatch) {
        // User entered 2 different PINs, show error and offer to try again
        // Used only on T1B1, T2T1 shows pins mismatch error on its display
        return (
            <OnboardingCard
                icon={LockKeyIcon}
                heading={<Translation id="TR_PIN_MISMATCH_HEADING" />}
                data-testid="@pin-mismatch"
                innerActions={
                    <OnboardingCard.Button
                        onClick={onTryAgain}
                        data-testid="@pin-mismatch/try-again-button"
                    >
                        <Translation id="TR_TRY_AGAIN" />
                    </OnboardingCard.Button>
                }
            />
        );
    }

    if (status === 'success') {
        return null;
    }

    // 'initial', 'enter-pin', 'repeat-pin' states
    return (
        <>
            {showSkipConfirmation && (
                <SkipStepConfirmation onCancel={() => setShowSkipConfirmation(false)} />
            )}
            <OnboardingCard
                icon={LockKeyIcon}
                heading={
                    <>
                        {status === 'initial' && <Translation id="TR_PIN_HEADING_INITIAL" />}
                        {status === 'enter-pin' && <Translation id="TR_PIN_HEADING_FIRST" />}
                        {status === 'repeat-pin' && <Translation id="TR_PIN_HEADING_REPEAT" />}
                    </>
                }
                description={<Translation id="TR_PIN_SUBHEADING" />}
                innerActions={
                    // "Create a pin" button to start the process, continue button after the pin is set (as outerAction), no primary CTA during the setup procedure on T2T1
                    !showConfirmationPrompt && (
                        <OnboardingCard.Button
                            data-testid="@onboarding/set-pin-button"
                            onClick={createPin}
                        >
                            <Translation id="TR_SET_PIN" />
                        </OnboardingCard.Button>
                    )
                }
                outerActions={
                    // show skip button only if we are not done yet with setting up the pin (state is other than success state)
                    // and if confirmation prompt is not active (I guess there is no point showing back btn which can't be clicked because it is under the modal)
                    !showConfirmationPrompt && (
                        <OnboardingCard.SecondaryButton
                            data-testid="@onboarding/skip-button"
                            onClick={skipPin}
                        >
                            <Translation id="TR_SKIP" />
                        </OnboardingCard.SecondaryButton>
                    )
                }
                device={device}
                isConfirmedOnDevice={!!showConfirmationPrompt}
                isActionAbortable={true}
            >
                {/* // device requested showing a pin matrix, show the matrix also on "repeat-pin" status until we get fail or success response from the device */}
                {(showPinMatrix || status === 'repeat-pin') && (
                    <Column gap={16} alignItems="center">
                        <PinMatrix pin={pin} setPin={setPin} onSubmit={handlePinSubmit} />
                        <Button onClick={handlePinSubmit} data-testid="@pin/submit-button">
                            <Translation id="TR_CONFIRM" />
                        </Button>
                    </Column>
                )}
            </OnboardingCard>
        </>
    );
};
