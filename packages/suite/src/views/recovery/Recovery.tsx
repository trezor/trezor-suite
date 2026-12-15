import { useState } from 'react';
import { useIntl } from 'react-intl';

import { useDevice } from '@suite/device';
import { Translation, messages } from '@suite/intl';
import { MODAL_CONTEXT_DEVICE, selectModal, selectModalRequestId } from '@suite/modal';
import {
    type RecoveryInputType,
    type SeedInputStatus,
    type WordCount,
    checkSeedThunk,
    isRecoveryInputTypeDisabled,
    recoveryActions,
    selectRecoveryError,
    selectRecoveryStatus,
} from '@suite/recovery';
import {
    selectDeviceButtonRequestsByPath,
    selectSelectedDeviceKey,
    usePin,
} from '@suite-common/device';
import { isDeviceAcquired } from '@suite-common/suite-utils';
import { Box, H2, Image, Modal, Paragraph } from '@trezor/components';
import TrezorConnect, { UI_REQUESTS } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { DeviceModelInternal } from '@trezor/device-utils';
import { CheckIcon, WarningIcon } from '@trezor/icons';
import { ConfirmOnDevicePill } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { Loading } from '#src/components/suite/Loading';
import { PinMatrix } from '#src/components/suite/PinMatrix/PinMatrix';
import { WordInputAdvanced } from '#src/components/suite/WordInputAdvanced';
import { useSelector } from '#src/hooks/suite/useSelector';
import type { ForegroundAppProps } from '#src/types/suite';

import { EnterOnDeviceStep } from './steps/EnterOnDeviceStep';
import { InitialStep } from './steps/InitialStep';
import { RequestConfirmationStep } from './steps/RequestConfirmationStep';
import { SelectRecoveryTypeStep } from './steps/SelectRecoveryTypeStep';
import { SelectWordCountStep } from './steps/SelectWordCountStep';
import { WordInputStep } from './steps/WordInputStep';

export const Recovery = ({ onCancel }: ForegroundAppProps) => {
    const recoveryStatus = useSelector(selectRecoveryStatus);
    const recoveryError = useSelector(selectRecoveryError);
    const modal = useSelector(selectModal);
    const { dispatch } = useServices(injectDispatch);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { device, isLocked } = useDevice(selectedDeviceKey);
    const [isUnderstood, setIsUnderstood] = useState(false);
    const [wordCount, setWordCount] = useState<WordCount | undefined>();
    const [recoveryInputType, setRecoveryInputType] = useState<RecoveryInputType | undefined>();
    const intl = useIntl();
    const pinRequestId = useSelector(selectModalRequestId);
    const buttonRequests = useSelector(state =>
        selectDeviceButtonRequestsByPath(state, device?.path),
    );
    const { pin, setPin, handlePinSubmit } = usePin(buttonRequests, pinRequestId);

    const deviceModelInternal = device?.features?.internal_model;
    const isT1B1 = deviceModelInternal === DeviceModelInternal.T1B1;
    const statesInProgressBar: SeedInputStatus[] = isT1B1
        ? [
              'initial',
              'select-word-count',
              'select-recovery-type',
              'waiting-for-confirmation',
              'in-progress',
          ]
        : ['initial', 'in-progress'];
    const hasFinished = recoveryStatus === 'finished';
    const hasError = recoveryError !== undefined;
    const hasBackClick = ['select-word-count', 'select-recovery-type'].includes(recoveryStatus);

    const handleClose = () => {
        if (['in-progress', 'waiting-for-confirmation'].includes(recoveryStatus)) {
            TrezorConnect.cancel({ reason: intl.formatMessage(messages.TR_CANCELLED) });
        } else {
            onCancel();
        }
    };

    const handleBackClick = () => {
        const currentIndex = statesInProgressBar.indexOf(recoveryStatus);
        // Fall back to 'initial' when the current status is not part of this device model's progress
        // bar (e.g. a T1B1-only status lingering after hot-swapping to a touch device), which would
        // otherwise produce an out-of-bounds index and dispatch setStatus(undefined).
        const previousState: SeedInputStatus =
            (currentIndex > 0 ? statesInProgressBar[currentIndex - 1] : undefined) ?? 'initial';
        dispatch(recoveryActions.setStatus(previousState));
    };

    if (!isDeviceAcquired(device) || !deviceModelInternal) {
        return (
            <Modal
                heading={<Translation id="TR_RECONNECT_HEADER" />}
                onCancel={onCancel}
                data-testid="@recovery/no-device"
                width={400}
            >
                <Image image="CONNECT_DEVICE" />
            </Modal>
        );
    }

    const getStep = () => {
        switch (recoveryStatus) {
            case 'initial':
                return (
                    <InitialStep
                        isUnderstood={isUnderstood}
                        setIsUnderstood={setIsUnderstood}
                        deviceKey={selectedDeviceKey}
                    />
                );
            case 'select-word-count':
                return <SelectWordCountStep setWordCount={setWordCount} wordCount={wordCount} />;
            case 'select-recovery-type':
                return (
                    <SelectRecoveryTypeStep
                        setRecoveryInputType={setRecoveryInputType}
                        recoveryInputType={recoveryInputType}
                    />
                );
            case 'waiting-for-confirmation':
            case 'in-progress':
                // When T1B1 requests PIN confirmation, the status is still 'waiting-for-confirmation'
                // so we need to check the modal context to know if we should show the loading indicator
                if (modal.context !== MODAL_CONTEXT_DEVICE) {
                    return (
                        <Box padding={32}>
                            <Loading />
                        </Box>
                    );
                }

                // Do not rely on Capability_PassphraseEntry feature. For ancient firmwares it's not there,
                // and we want to allow devices that have unsupported FW to be able to check the seed.
                if (isT1B1) {
                    switch (modal.windowType) {
                        case UI_REQUESTS.REQUEST_PIN:
                            return (
                                <PinMatrix
                                    pin={pin}
                                    setPin={setPin}
                                    onSubmit={handlePinSubmit}
                                    showLabel
                                />
                            );
                        case 'ButtonRequest_Other':
                            return <RequestConfirmationStep />;
                        case 'WordRequestType_Plain':
                            return <WordInputStep />;
                        case 'WordRequestType_Matrix6':
                            return <WordInputAdvanced count={6} />;
                        case 'WordRequestType_Matrix9':
                            return <WordInputAdvanced count={9} />;
                    }
                }

                return <EnterOnDeviceStep deviceModelInternal={deviceModelInternal} />;
            case 'finished':
                return !hasError ? (
                    <>
                        <H2 data-testid="@recovery/success-title">
                            <Translation id="TR_SEED_CHECK_SUCCESS_TITLE" />
                        </H2>
                        <Paragraph
                            typographyStyle="body-sm"
                            intent="neutral"
                            priority="secondary"
                            margin={{ top: 8 }}
                        >
                            <Translation id="TR_SEED_CHECK_SUCCESS_DESC" />
                        </Paragraph>
                    </>
                ) : (
                    <>
                        <H2>
                            <Translation id="TR_SEED_CHECK_FAIL_TITLE" />
                        </H2>
                        <Paragraph
                            typographyStyle="body-sm"
                            intent="neutral"
                            priority="secondary"
                            margin={{ top: 8 }}
                        >
                            <Translation id="TR_RECOVERY_ERROR" values={{ error: recoveryError }} />
                        </Paragraph>
                    </>
                );
        }
    };

    const getBottomContentPrimaryButton = () => {
        switch (recoveryStatus) {
            case 'initial':
                return (
                    <Modal.Button
                        onClick={() =>
                            isT1B1
                                ? dispatch(recoveryActions.setStatus('select-word-count'))
                                : dispatch(checkSeedThunk())
                        }
                        isDisabled={!isUnderstood || isLocked()}
                        data-testid="@recovery/start-button"
                    >
                        <Translation id="TR_START" />
                    </Modal.Button>
                );
            case 'select-word-count':
                return (
                    <Modal.Button
                        isDisabled={!wordCount}
                        onClick={() => {
                            if (!wordCount) return;

                            dispatch(recoveryActions.setWordsCount(wordCount));

                            // For T1B1 with 12 or 18 words, skip recovery type selection and use Advanced recovery
                            // For 24 words, show the recovery type selection
                            const shouldSkipSelection = isRecoveryInputTypeDisabled(
                                deviceModelInternal,
                                wordCount,
                                'standard',
                            );

                            if (shouldSkipSelection) {
                                dispatch(recoveryActions.setRecoveryInputType('advanced'));
                                dispatch(checkSeedThunk());
                            } else {
                                dispatch(recoveryActions.setStatus('select-recovery-type'));
                            }
                        }}
                        data-testid="@recovery/continue-button"
                    >
                        <Translation id="TR_CONTINUE" />
                    </Modal.Button>
                );
            case 'select-recovery-type':
                return (
                    <Modal.Button
                        isDisabled={!recoveryInputType}
                        onClick={() => {
                            if (!recoveryInputType) return;

                            dispatch(recoveryActions.setRecoveryInputType(recoveryInputType));
                            dispatch(checkSeedThunk());
                        }}
                        data-testid="@recovery/continue-button"
                    >
                        <Translation id="TR_CONTINUE" />
                    </Modal.Button>
                );
            case 'waiting-for-confirmation':
                if (
                    isT1B1 &&
                    modal.context === MODAL_CONTEXT_DEVICE &&
                    modal.windowType === UI_REQUESTS.REQUEST_PIN
                ) {
                    return (
                        <Modal.Button onClick={handlePinSubmit} data-testid="@pin/submit-button">
                            <Translation id="TR_CONFIRM" />
                        </Modal.Button>
                    );
                }
        }
    };

    const getIcon = () => {
        if (recoveryStatus === 'finished') {
            return hasError ? WarningIcon : CheckIcon;
        }

        return undefined;
    };

    const getIntent = () => {
        if (recoveryStatus === 'in-progress') {
            return 'info';
        }

        return hasError ? 'warning' : 'brand';
    };

    const getWidth = () => {
        switch (recoveryStatus) {
            case 'initial':
                return 680;
            case 'waiting-for-confirmation':
                return 400;
            case 'in-progress':
                return isT1B1 ? 400 : 600;
            default:
                return 600;
        }
    };

    return (
        <Modal.Backdrop>
            {['in-progress', 'waiting-for-confirmation'].includes(recoveryStatus) && (
                <ConfirmOnDevicePill
                    title={<Translation id="TR_CONFIRM_ON_TREZOR" />}
                    deviceModelInternal={device.features.internal_model}
                    deviceUnitColor={device.features.unit_color}
                    onCancel={handleClose}
                />
            )}
            <Modal.ModalBase
                heading={hasError ? undefined : <Translation id="TR_CHECK_RECOVERY_SEED" />}
                description={
                    statesInProgressBar.includes(recoveryStatus) ? (
                        <Translation
                            id="TR_STEP_OF_TOTAL"
                            values={{
                                index: statesInProgressBar.indexOf(recoveryStatus) + 1,
                                total: statesInProgressBar.length,
                            }}
                        />
                    ) : undefined
                }
                bottomContent={
                    <>
                        {getBottomContentPrimaryButton()}
                        {hasFinished && (
                            <Modal.Button priority="primary" onClick={handleClose}>
                                <Translation id="TR_CLOSE" />
                            </Modal.Button>
                        )}
                    </>
                }
                onBackClick={hasBackClick ? handleBackClick : undefined}
                onCancel={handleClose}
                intent={getIntent()}
                icon={getIcon()}
                width={getWidth()}
            >
                {getStep()}
            </Modal.ModalBase>
        </Modal.Backdrop>
    );
};
