import { useEffect, useState } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import { selectModal, selectModalRequestId } from '@suite/modal';
import { OnboardingCard, type OnboardingCardProps } from '@suite/onboarding-components';
import {
    type DeviceRootState,
    selectDeviceButtonRequestsByPath,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Column } from '@trezor/components';
import TrezorConnect, { UI_RESPONSE } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { LockKeyIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { changePinThunk } from '#src/actions/settings/deviceSettingsActions';
import { SkipStepConfirmation } from '#src/components/onboarding/SkipStepConfirmation';
import { PinMatrix } from '#src/components/suite/PinMatrix/PinMatrix';
import { useOnboarding } from '#src/hooks/suite/useOnboarding';
import { useSelector } from '#src/hooks/suite/useSelector';

import { PinSetupTips } from './PinSetupTips';

type PinSetupStatus = 'initial' | 'enter-pin' | 'repeat-pin';

const PIN_MATRIX_HEADING_ID = {
    initial: 'TR_PIN_HEADING_INITIAL',
    'enter-pin': 'TR_PIN_HEADING_FIRST',
    'repeat-pin': 'TR_PIN_HEADING_REPEAT',
} as const satisfies Record<PinSetupStatus, TranslationKey>;

type PinStepCardProps = Pick<
    OnboardingCardProps,
    'heading' | 'description' | 'innerActions' | 'outerActions'
>;

const getPinStepCardProps = ({
    status,
    isPINMatrixVisible,
    showSetupActions,
    onConfirmPin,
    onCreatePin,
    onSkipPin,
}: {
    status: PinSetupStatus;
    isPINMatrixVisible: boolean;
    showSetupActions: boolean;
    onConfirmPin: () => void;
    onCreatePin: () => void;
    onSkipPin: () => void;
}): PinStepCardProps => {
    if (isPINMatrixVisible) {
        return {
            heading: <Translation id={PIN_MATRIX_HEADING_ID[status]} />,
            description: <Translation id="TR_PIN_SUBHEADING" />,
            innerActions: (
                <OnboardingCard.Button onClick={onConfirmPin} data-testid="@pin/submit-button">
                    <Translation id="TR_CONFIRM" />
                </OnboardingCard.Button>
            ),
            outerActions: undefined,
        };
    }

    if (showSetupActions) {
        return {
            heading: <Translation id="TR_PIN_SETUP_HEADING" />,
            description: <Translation id="TR_PIN_SETUP_PURPOSE" />,
            innerActions: (
                <OnboardingCard.Button
                    onClick={onCreatePin}
                    data-testid="@onboarding/set-pin-button"
                >
                    <Translation id="TR_SET_PIN" />
                </OnboardingCard.Button>
            ),
            outerActions: (
                <OnboardingCard.SecondaryButton
                    data-testid="@onboarding/skip-button"
                    onClick={onSkipPin}
                >
                    <Translation id="TR_SKIP" />
                </OnboardingCard.SecondaryButton>
            ),
        };
    }

    return {};
};

export const PinStep = () => {
    const [showSkipConfirmation, setShowSkipConfirmation] = useState(false);
    const [status, setStatus] = useState<PinSetupStatus | 'success'>('initial');
    const [pin, setPin] = useState('');
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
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
    const showConfirmationPrompt = buttonRequests.some(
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

    const isPINMatrixVisible = showPinMatrix || status === 'repeat-pin';
    const showSetupActions = !showConfirmationPrompt;

    return (
        <>
            {showSkipConfirmation && (
                <SkipStepConfirmation onCancel={() => setShowSkipConfirmation(false)} />
            )}
            <Column justifyContent="center">
                <OnboardingCard
                    icon={LockKeyIcon}
                    device={device}
                    isConfirmedOnDevice={showConfirmationPrompt}
                    isActionAbortable={true}
                    {...getPinStepCardProps({
                        status,
                        isPINMatrixVisible,
                        showSetupActions,
                        onConfirmPin: handlePinSubmit,
                        onCreatePin: createPin,
                        onSkipPin: skipPin,
                    })}
                >
                    <Column alignItems="center">
                        {isPINMatrixVisible ? (
                            <PinMatrix pin={pin} setPin={setPin} onSubmit={handlePinSubmit} />
                        ) : (
                            <PinSetupTips />
                        )}
                    </Column>
                </OnboardingCard>
            </Column>
        </>
    );
};
