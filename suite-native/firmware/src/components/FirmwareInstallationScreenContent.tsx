import React, { useCallback, useEffect, useEffectEvent, useMemo } from 'react';
import { FadeInDown, FadeOutDown, LinearTransition } from 'react-native-reanimated';

import { useNavigation } from '@react-navigation/native';
import { useKeepAwake } from 'expo-keep-awake';

import { firmwareActions } from '@suite-common/firmware';
import { AnimatedView, Box, Button, VStack, useBottomSheetModal } from '@suite-native/atoms';
import {
    ConfirmOnTrezorWrapper,
    useConfirmOnTrezorController,
} from '@suite-native/confirm-on-trezor';
import { Translation } from '@suite-native/intl';
import { SUITE_MOBILE_SUPPORT_URL, useOpenLink } from '@suite-native/link';
import { DynamicScreenHeader, useInterceptNativeNavigation } from '@suite-native/navigation';
import { reportSecurityCheck } from '@suite-native/sentry';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { setTemporaryRememberedDeviceThunk } from '../firmwareThunks';
import { DoNotCloseAppBottomSheetTrigger } from './DoNotCloseAppBottomSheetTrigger';
import { FirmwareInstallationProgressTitles } from './FirmwareInstallationProgressTitles';
import { MayBeStuckBottomSheet } from './MayBeStuckBottomSheet';
import { TrezorFacts } from './TrezorFacts';
import {
    PROGRESS_RING_PADDING,
    UpdateProgressIndicator,
    type UpdateProgressIndicatorStatus,
} from './UpdateProgressIndicator';
import { useFirmware } from '../hooks/useFirmware';
import { useFirmwareAnalytics } from '../hooks/useFirmwareAnalytics';

const bottomButtonsContainerStyle = prepareNativeStyle(() => ({
    position: 'absolute',
    width: '100%',
    bottom: 0,
}));

type FirmwareInstallationScreenContentProps = {
    onFirmwareInstallationSuccess: () => void;
    onFirmwareInstallationFailure?: () => void;
    isRetryAllowed?: boolean;
    isTemporaryRememeberAllowed?: boolean;
    navigationLocation: 'settings' | 'onboarding';
    onCancelAction?: () => void;
};

// This component is shared between `module-onboarding` and `module-device-settings`.
// Avoid doing anything module specific in this file!!!
export const FirmwareInstallationScreenContent = ({
    onFirmwareInstallationSuccess,
    onFirmwareInstallationFailure,
    onCancelAction,
    isRetryAllowed = true,
    isTemporaryRememeberAllowed = true,
    navigationLocation,
}: FirmwareInstallationScreenContentProps) => {
    useKeepAwake(); // Prevents screen from sleeping while installing firmware (might take few minutes).

    const { dispatch } = useServices(injectDispatch);
    const { applyStyle } = useNativeStyles();
    const navigation = useNavigation();

    const {
        bottomSheetRef,
        openModal,
        closeModal: closeMayBeStuckBottomSheet,
    } = useBottomSheetModal();

    const {
        operation,
        setIsFirmwareInstallationRunning,
        confirmOnDevice,
        firmwareUpdate,
        progress,
        status,
        resetReducer,
        translatedText,
        mayBeStuck,
        originalDevice,
        targetFirmwareType,
    } = useFirmware({ navigationLocation });
    const {
        handleAnalyticsReportFinished,
        handleAnalyticsReportStuck,
        handleAnalyticsReportCancelled,
        handleAnalyticsReportStarted,
    } = useFirmwareAnalytics({
        device: originalDevice,
        targetFirmwareType,
        navigationLocation,
    });
    const { revealConfirmOnTrezorSheet, confirmOnTrezorRef, isSheetOpen, closeSheet } =
        useConfirmOnTrezorController();
    const openLink = useOpenLink();

    const deviceInternalModel = originalDevice?.features?.internal_model;
    const deviceRevision = originalDevice?.features?.revision;
    const deviceFirmwareVendor = originalDevice?.features?.fw_vendor;

    const openMayBeStuckBottomSheet = () => {
        handleAnalyticsReportStuck('modalPart1');
        openModal();
    };

    useEffect(() => {
        // On the first render, set the firmware installation status to 'initial'. A firmware update might have
        // happened before, and we want to avoid showing any previous result when user returns to this screen.
        dispatch(firmwareActions.setStatus('initial'));
    }, [dispatch]);

    useEffect(() => {
        if (!isTemporaryRememeberAllowed) return;

        // This will prevent device from being forgotten after firmware update, so discovery will not run again
        dispatch(setTemporaryRememberedDeviceThunk({ temporaryRemember: true }));

        return () => {
            dispatch(setTemporaryRememberedDeviceThunk({ temporaryRemember: false }));
            resetReducer();
            setIsFirmwareInstallationRunning(false);
        };
    }, [dispatch, isTemporaryRememeberAllowed, resetReducer, setIsFirmwareInstallationRunning]);

    const handleFirmwareUpdateFinished = useCallback(() => {
        if (status !== 'thp-pairing') {
            setIsFirmwareInstallationRunning(false);
        }
        onFirmwareInstallationSuccess();
    }, [status, onFirmwareInstallationSuccess, setIsFirmwareInstallationRunning]);

    const handleCancel = useCallback(() => {
        navigation.goBack();
    }, [navigation]);

    const startFirmwareUpdate = useCallback(async () => {
        setIsFirmwareInstallationRunning(true);
        const result = await firmwareUpdate();

        if (!result) {
            handleAnalyticsReportFinished({ error: 'Unknown error swallowed by redux.' });

            // some error happened probably, handled in redux, we don't want to navigate anywhere
            return;
        }
        if (!result.success) {
            if (
                // Action cancelled on device
                result.error?.code === 'Failure_ActionCancelled'
            ) {
                handleAnalyticsReportCancelled();
                onFirmwareInstallationFailure?.();

                return;
            }

            handleAnalyticsReportFinished({ error: result.error?.message ?? 'Unknown error' });

            return;
        }

        const { versionCheck, bootloaderVersion, binaryVersion, installedVersion, releaseVersion } =
            result.payload;

        if (versionCheck === false) {
            reportSecurityCheck({
                level: 'error',
                checkType: 'Firmware version',
                contextData: {
                    model: deviceInternalModel,
                    revision: deviceRevision,
                    vendor: deviceFirmwareVendor,
                    bootloaderVersion,
                    binaryVersion,
                    installedVersion,
                    releaseVersion,
                    error: 'Unexpected firmware version change during firmware update.',
                },
            });
        }

        handleAnalyticsReportFinished();
    }, [
        setIsFirmwareInstallationRunning,
        firmwareUpdate,
        handleAnalyticsReportFinished,
        handleAnalyticsReportCancelled,
        onFirmwareInstallationFailure,
        deviceInternalModel,
        deviceRevision,
        deviceFirmwareVendor,
    ]);

    const handleRetry = useCallback(async () => {
        await TrezorConnect.cancel();
        // We should put retry before resetReducer because then we may not have information about the device
        handleAnalyticsReportStarted({ startType: 'retry' });
        resetReducer();
        startFirmwareUpdate();
    }, [startFirmwareUpdate, resetReducer, handleAnalyticsReportStarted]);

    const handleContactSupport = useCallback(() => {
        openLink(SUITE_MOBILE_SUPPORT_URL);
    }, [openLink]);

    const startInitialFirmwareUpdate = useEffectEvent(() => {
        handleAnalyticsReportStarted({ startType: 'normal' });
        startFirmwareUpdate();
    });

    useEffect(() => {
        // Small delay to let initial screen animation finish
        const timeout = setTimeout(() => {
            startInitialFirmwareUpdate();
        }, 2000);

        return () => clearTimeout(timeout);
    }, []);

    const isError = status === 'error';
    const isDone = status === 'thp-pairing' || status === 'done' || operation === 'completed';

    const indicatorStatus: UpdateProgressIndicatorStatus = useMemo(() => {
        const isStarting = (status === 'started' && operation === null) || status === 'initial';

        if (isError) return 'error';
        if (isStarting) return 'starting';
        if (isDone) return 'success';
        if (!isStarting && !isError && !isDone) return 'inProgress';

        // shouldn't happen, but just to be safe
        return 'starting';
    }, [status, operation, isError, isDone]);

    const indicatorProgress = useMemo(() => {
        switch (indicatorStatus) {
            case 'error':
            case 'starting':
                return 0;
            case 'success':
                return 100;
            case 'inProgress':
            default:
                return progress;
        }
    }, [progress, indicatorStatus]);

    const showConfirmOnDevice = confirmOnDevice && !isError && !isDone;

    const buttonStyle = applyStyle(bottomButtonsContainerStyle);

    useInterceptNativeNavigation();

    useEffect(() => {
        if (isSheetOpen && !showConfirmOnDevice) {
            closeSheet();

            return;
        }

        if (showConfirmOnDevice) revealConfirmOnTrezorSheet();
    }, [closeSheet, isSheetOpen, showConfirmOnDevice, revealConfirmOnTrezorSheet]);

    const isDontCloseAppAlertDisplayed =
        indicatorStatus === 'inProgress' && !isSheetOpen && !mayBeStuck && !isDone;

    return (
        <ConfirmOnTrezorWrapper
            isManualControlEnabled
            controlRef={confirmOnTrezorRef}
            closeAction={onCancelAction ?? handleCancel}
            closeActionType="close"
            defaultHeader={
                isError && (
                    <DynamicScreenHeader closeActionType="close" closeAction={handleCancel} />
                )
            }
            isCloseButtonDisabled
        >
            <Box flex={1}>
                <VStack
                    flex={1}
                    justifyContent="center"
                    alignItems="center"
                    spacing={operation === 'installing' ? 32 - PROGRESS_RING_PADDING : 'sp8'}
                >
                    <UpdateProgressIndicator
                        status={indicatorStatus}
                        progress={indicatorProgress}
                    />
                    {operation === 'installing' ? (
                        <TrezorFacts />
                    ) : (
                        <FirmwareInstallationProgressTitles
                            title={translatedText.title}
                            subtitle={translatedText.subtitle}
                        />
                    )}
                </VStack>
                {isError && (
                    <VStack spacing="sp12" style={buttonStyle}>
                        {isRetryAllowed && (
                            <Button onPress={handleRetry} intent="critical" priority="primary">
                                <Translation id="firmware.firmwareUpdateProgress.retryButton" />
                            </Button>
                        )}
                        <Button
                            onPress={handleContactSupport}
                            intent="neutral"
                            priority="secondary"
                        >
                            <Translation id="firmware.firmwareUpdateProgress.contactSupportButton" />
                        </Button>
                    </VStack>
                )}
                {mayBeStuck && (
                    <AnimatedView
                        entering={FadeInDown}
                        exiting={FadeOutDown}
                        layout={LinearTransition}
                        style={buttonStyle}
                    >
                        <Button
                            onPress={openMayBeStuckBottomSheet}
                            intent="neutral"
                            priority="secondary"
                        >
                            <Translation id="firmware.firmwareUpdateProgress.stuckButton" />
                        </Button>
                    </AnimatedView>
                )}
                {isDone && (
                    <AnimatedView
                        entering={FadeInDown}
                        exiting={FadeOutDown}
                        layout={LinearTransition}
                        style={buttonStyle}
                    >
                        <Button onPress={handleFirmwareUpdateFinished}>
                            <Translation id="generic.buttons.continue" />
                        </Button>
                    </AnimatedView>
                )}
                <DoNotCloseAppBottomSheetTrigger
                    isTriggerDisplayed={isDontCloseAppAlertDisplayed}
                />
            </Box>
            <MayBeStuckBottomSheet
                ref={bottomSheetRef}
                onClose={closeMayBeStuckBottomSheet}
                onAnalyticsReportStuck={handleAnalyticsReportStuck}
            />
        </ConfirmOnTrezorWrapper>
    );
};
