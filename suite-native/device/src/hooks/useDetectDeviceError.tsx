import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    acquireDeviceThunk,
    deviceActions,
    selectDeviceByKey,
    selectHasDeviceFirmwareInstalled,
    selectIsConnectedDeviceUninitialized,
    selectIsDevicePinLocked,
    selectIsDeviceThpLocked,
    selectIsNoPhysicalDeviceConnected,
    selectIsPortfolioTrackerDevice,
    selectIsUnacquiredDevice,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { startDiscoveryThunk } from '@suite-common/wallet-core';
import { useAlert } from '@suite-native/alerts';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { selectIsFirmwareInstallationRunning } from '@suite-native/firmware';
import { Translation } from '@suite-native/intl';
import { SUITE_MOBILE_SUPPORT_URL, useOpenLink } from '@suite-native/link';
import {
    AuthorizeDeviceStackRoutes,
    type HomeStackParamList,
    type HomeStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
    navigationContainerRef,
} from '@suite-native/navigation';
import { captureSentryException } from '@suite-native/sentry';
import { selectIsOnboardingFinished, selectShouldShowAutoEjectAlert } from '@suite-native/settings';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { SUITE_WEB_URL } from '@trezor/urls';

import { IncompatibleFirmwareModalAppendix } from '../components/IncompatibleFirmwareModalAppendix';
import { UnacquiredDeviceModalAppendix } from '../components/UnacquiredDeviceModalAppendix';
import { UninitializedDeviceModalAppendix } from '../components/UninitializedDeviceModalAppendix';
import {
    type NativeDeviceRootState,
    selectDeviceError,
    selectIsDeviceSetupSupported,
    selectIsFirmwareUpdateRequiredInApp,
    selectShouldFactoryResetBeVisible,
} from '../selectors';

type NavigationProps = StackToStackCompositeNavigationProps<
    HomeStackParamList,
    HomeStackRoutes.Home,
    RootStackParamList
>;

export const useDetectDeviceError = (deviceKey: DeviceKey | undefined) => {
    const [wasDeviceEjectedByUser, setWasDeviceEjectedByUser] = useState(false);
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const { hideAlert, showAlert } = useAlert();
    const openLink = useOpenLink();
    const navigation = useNavigation<NavigationProps>();

    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, deviceKey),
    );
    const isUnacquiredDevice = useSelector((state: DeviceRootState) =>
        selectIsUnacquiredDevice(state, selectedDevice?.key),
    );
    const isDeviceThpLocked = useSelector((state: DeviceRootState) =>
        selectIsDeviceThpLocked(state, selectedDevice?.key),
    );
    const isConnectedDeviceUninitialized = useSelector((state: DeviceRootState) =>
        selectIsConnectedDeviceUninitialized(state, selectedDevice?.key),
    );
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, selectedDevice?.key),
    );
    const isNoPhysicalDeviceConnected = useSelector(selectIsNoPhysicalDeviceConnected);
    const shouldFactoryResetBeVisible = useSelector((state: NativeDeviceRootState) =>
        selectShouldFactoryResetBeVisible(state, deviceKey),
    );
    const isFirmwareInstallationRunning = useSelector(selectIsFirmwareInstallationRunning);
    const hasDeviceFirmwareInstalled = useSelector((state: DeviceRootState) =>
        selectHasDeviceFirmwareInstalled(state, selectedDevice?.key),
    );
    const isOnboardingFinished = useSelector(selectIsOnboardingFinished);
    const isDeviceSetupSupported = useSelector((state: NativeDeviceRootState) =>
        selectIsDeviceSetupSupported(state, deviceKey),
    );
    const shouldShowAutoEjectAlert = useSelector(selectShouldShowAutoEjectAlert);
    const isDevicePinLocked = useSelector((state: DeviceRootState) =>
        selectIsDevicePinLocked(state, selectedDevice?.key),
    );

    const isFirmwareUpdateRequired = useSelector((state: NativeDeviceRootState) =>
        selectIsFirmwareUpdateRequiredInApp(state, deviceKey),
    );
    const deviceError = useSelector((state: NativeDeviceRootState) =>
        selectDeviceError(state, selectedDevice?.key),
    );

    const handleDisconnect = useCallback(() => {
        if (selectedDevice) {
            dispatch(deviceActions.deviceDisconnect(selectedDevice));

            analytics.report({
                type: events.ejectDeviceClickEvent.name,
                payload: { origin: 'deviceNotReadyModal' },
            });

            // it takes some time until the device disconnect action makes changes to the state,
            // so we need to make sure that the error alert won't reappear again before it happens.
            setWasDeviceEjectedByUser(true);
        }
    }, [selectedDevice, dispatch, analytics]);

    // If device is unacquired (restarted app, another app fetched device session, ...),
    // we cannot work with device anymore. Shouldn't happen on mobile app but just in case.
    useEffect(() => {
        if (
            selectedDevice &&
            isOnboardingFinished &&
            isUnacquiredDevice &&
            !isDevicePinLocked &&
            !isDeviceThpLocked &&
            !isFirmwareInstallationRunning
        ) {
            showAlert({
                title: <Translation id="moduleDevice.unacquiredDeviceModal.title" />,
                type: 'deviceError',
                description: <Translation id="moduleDevice.unacquiredDeviceModal.description" />,
                pictogramVariant: 'critical',
                primaryButtonTitle: <Translation id="moduleDevice.unacquiredDeviceModal.button" />,
                appendix: <UnacquiredDeviceModalAppendix />,
                onPressPrimaryButton: async () => {
                    const acquireResult = await dispatch(
                        acquireDeviceThunk({ requestedDevice: selectedDevice }),
                    );
                    if (acquireResult.type === acquireDeviceThunk.fulfilled.type) {
                        dispatch(
                            startDiscoveryThunk({
                                device: selectedDevice,
                                trigger: 'device-connect',
                            }),
                        );
                    }
                },
                testID: '@device/errors/alert/unacquired-device',
            });
        } else {
            hideAlert('deviceError');
        }
    }, [
        selectedDevice,
        isDevicePinLocked,
        isOnboardingFinished,
        isUnacquiredDevice,
        isDeviceThpLocked,
        isFirmwareInstallationRunning,
        dispatch,
        hideAlert,
        showAlert,
    ]);

    useEffect(() => {
        const canShowFirmwareAlert =
            isOnboardingFinished && !isPortfolioTrackerDevice && !wasDeviceEjectedByUser;

        // Generic mechanism, but in practice, this is displayed for T1B1 with old FW that Suite Mobile doesn't support (cannot update).
        // On the other hand, a device with unsupported FW that **can** be upgraded, is handled by useOnDeviceReadyNavigation and HomeScreen.
        if (isFirmwareUpdateRequired && !isDeviceSetupSupported && canShowFirmwareAlert) {
            showAlert({
                title: <Translation id="moduleDevice.unsupportedFirmwareModal.title" />,
                description: <Translation id="moduleDevice.unsupportedFirmwareModal.description" />,
                type: 'deviceError',
                pictogramVariant: 'critical',
                primaryButtonTitle: <Translation id="generic.buttons.eject" />,
                primaryButtonColorProps: { intent: 'neutral', priority: 'secondary' },
                appendix: <IncompatibleFirmwareModalAppendix />,
                onPressPrimaryButton: () => {
                    handleDisconnect();
                    analytics.report({
                        type: events.unsupportedDeviceEvent.name,
                        payload: { deviceState: 'unsupportedFirmware' },
                    });
                },
                testID: '@device/errors/alert/unsupported-firmware',
            });
        }
    }, [
        isFirmwareUpdateRequired,
        isOnboardingFinished,
        isPortfolioTrackerDevice,
        wasDeviceEjectedByUser,
        dispatch,
        showAlert,
        handleDisconnect,
        isDeviceSetupSupported,
        analytics,
    ]);

    useEffect(() => {
        if (!isOnboardingFinished || isDeviceSetupSupported) return;

        if (
            isConnectedDeviceUninitialized &&
            !isFirmwareInstallationRunning &&
            !wasDeviceEjectedByUser &&
            !isUnacquiredDevice &&
            !deviceError &&
            !shouldFactoryResetBeVisible
        ) {
            if (hasDeviceFirmwareInstalled) {
                showAlert({
                    title: <Translation id="moduleDevice.noSeedWithFWModal.title" />,
                    pictogramVariant: 'success',
                    type: 'deviceError',
                    description: <Translation id="moduleDevice.noSeedWithFWModal.description" />,
                    primaryButtonTitle: (
                        <Translation id="moduleDevice.noSeedWithFWModal.primaryButton" />
                    ),
                    primaryButtonIconLeft: 'arrowLineUpRight',
                    onPressPrimaryButton: () => {
                        openLink(SUITE_WEB_URL);

                        analytics.report({
                            type: events.unsupportedDeviceEvent.name,
                            payload: { deviceState: 'noSeedWithFirmware' },
                        });
                    },
                    testID: '@device/errors/alert/no-seed/firmware',
                });
            } else {
                showAlert({
                    title: <Translation id="moduleDevice.noSeedModal.title" />,
                    type: 'deviceError',
                    textAlign: 'left',
                    description: <Translation id="moduleDevice.noSeedModal.description" />,
                    primaryButtonTitle: <Translation id="moduleDevice.noSeedModal.primaryButton" />,
                    primaryButtonIconLeft: 'arrowLineUpRight',
                    appendix: <UninitializedDeviceModalAppendix />,
                    onPressPrimaryButton: () => {
                        openLink(SUITE_WEB_URL);

                        analytics.report({
                            type: events.unsupportedDeviceEvent.name,
                            payload: { deviceState: 'noSeed' },
                        });
                    },
                    secondaryButtonTitle: <Translation id="generic.buttons.cancel" />,
                    onPressSecondaryButton: handleDisconnect,
                    testID: '@device/errors/alert/no-seed',
                });
            }
        }
    }, [
        hasDeviceFirmwareInstalled,
        isConnectedDeviceUninitialized,
        isFirmwareInstallationRunning,
        isOnboardingFinished,
        isUnacquiredDevice,
        wasDeviceEjectedByUser,
        showAlert,
        openLink,
        deviceError,
        handleDisconnect,
        isDeviceSetupSupported,
        shouldFactoryResetBeVisible,
        analytics,
    ]);

    useEffect(() => {
        if (
            shouldFactoryResetBeVisible &&
            !isFirmwareInstallationRunning &&
            !wasDeviceEjectedByUser &&
            isOnboardingFinished &&
            navigationContainerRef.isReady()
        ) {
            navigationContainerRef.reset({
                index: 0,
                routes: [{ name: RootStackRoutes.BootloaderMode }],
            });
        }
    }, [
        shouldFactoryResetBeVisible,
        isFirmwareInstallationRunning,
        isOnboardingFinished,
        navigation,
        wasDeviceEjectedByUser,
    ]);

    useEffect(() => {
        if (deviceError && !isUnacquiredDevice && isOnboardingFinished) {
            captureSentryException(new Error(`device error - ${deviceError}`));

            showAlert({
                title: <Translation id="moduleDevice.genericErrorModal.title" />,
                description: <Translation id="moduleDevice.genericErrorModal.description" />,
                type: 'deviceError',
                pictogramVariant: 'critical',
                primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
                primaryButtonTitle: (
                    <Translation id="moduleDevice.genericErrorModal.buttons.reconnect" />
                ),
                onPressPrimaryButton: () => {
                    handleDisconnect();
                    navigation.navigate(RootStackRoutes.AuthorizeDeviceStack, {
                        screen: AuthorizeDeviceStackRoutes.ConnectAndUnlockDevice,
                    });
                },
                secondaryButtonTitle: (
                    <Translation id="moduleDevice.genericErrorModal.buttons.help" />
                ),
                secondaryButtonColorProps: { intent: 'critical', priority: 'secondary' },
                onPressSecondaryButton: () => openLink(SUITE_MOBILE_SUPPORT_URL),
                testID: '@device/errors/alert/error',
            });
        }
    }, [
        deviceError,
        handleDisconnect,
        isOnboardingFinished,
        isUnacquiredDevice,
        navigation,
        openLink,
        showAlert,
    ]);

    useEffect(() => {
        // Hide the error alert when the device is disconnected.
        // Device with error can't be view-only.
        // Edge case: If user has connected two devices simultaneously,
        // it will not hide the alert.
        if (isNoPhysicalDeviceConnected && !shouldShowAutoEjectAlert) {
            hideAlert('deviceError');
        }
    }, [isNoPhysicalDeviceConnected, hideAlert, shouldShowAutoEjectAlert]);
};
