import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useSelector } from 'react-redux';

import { useSetAtom } from 'jotai';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectHasDeviceFirmwareInstalled,
    selectIsDeviceInitialized,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    type PersistentDeviceDataRootState,
    persistentDeviceDataActions,
    selectDeviceNeedsManualCheck,
} from '@suite-common/persistent-device-data';
import { type DeviceKey } from '@suite-common/suite-types';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Box, Button, Text, TextButton, VStack } from '@suite-native/atoms';
import { useCoinLabel } from '@suite-native/device';
import { Translation } from '@suite-native/intl';
import {
    type DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    type RootStackParamList,
    type StackToStackCompositeScreenProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { type DeviceModelInternal } from '@trezor/device-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { resetOnboardingAnalyticsAtom } from '../../atoms';
import { DeviceModelImage } from '../components/DeviceModelImage';
import { DeviceOnboardingScreenWithExitButton } from '../components/DeviceOnboardingScreenWithExitButton';
import { HeaderUnderlineSvg } from '../components/HeaderUnderlineSvg';
import { useNavigateAfterDeviceVisualCheck } from '../hooks/useNavigateAfterDeviceVisualCheck';

type DeviceVisualCheckScreenContentProps = {
    deviceKey: DeviceKey | undefined;
    deviceModel: DeviceModelInternal;
};

const DeviceVisualCheckScreenContent = ({
    deviceKey,
    deviceModel,
}: DeviceVisualCheckScreenContentProps) => {
    const hasDeviceFirmwareInstalled = useSelector((state: DeviceRootState) =>
        selectHasDeviceFirmwareInstalled(state, deviceKey),
    );
    const coinLabel = useCoinLabel(deviceKey);

    return (
        <VStack spacing="sp32">
            {!hasDeviceFirmwareInstalled && (
                <Box alignItems="center">
                    <Text variant="headline-md" textAlign="center" style={{ letterSpacing: -0.5 }}>
                        <Translation
                            id="moduleDeviceOnboarding.uninitializedDeviceLandingScreen.noFirmware.title"
                            values={{
                                coinLabel,
                            }}
                        />
                    </Text>
                    <HeaderUnderlineSvg />
                </Box>
            )}
            <DeviceModelImage
                deviceModel={deviceModel}
                size={hasDeviceFirmwareInstalled ? 'small' : 'normal'}
            />
        </VStack>
    );
};

/**
 * First step of Device Visual check, which is shared for both devices with and without firmware.
 * It is also the entry point of the device onboarding flow, so if the check has been already passed,
 * it is skipped right away.
 *
 * See also PackagingVisualCheckScreen, the 2nd step only for devices without firmware.
 * Note that this is a different design from Web/Desktop, where there are separate screens for both cases, with no 2nd step.
 */
export const DeviceVisualCheckScreen = ({
    navigation,
    route: { params },
}: StackToStackCompositeScreenProps<
    DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes.DeviceVisualCheck,
    RootStackParamList
>) => {
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const { deviceModel } = params;
    // Onboarding follows the selection on purpose. The device being set up is not remembered, so
    // its entry is removed when it disconnects (firmware installation, wipe) and the reconnected
    // device is a new entry with a new key: a key kept for the whole flow would stop naming it.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const deviceId = device?.id;
    const hasDeviceFirmwareInstalled = useSelector((state: DeviceRootState) =>
        selectHasDeviceFirmwareInstalled(state, selectedDeviceKey),
    );
    const isDeviceInitialized = useSelector((state: DeviceRootState) =>
        selectIsDeviceInitialized(state, selectedDeviceKey),
    );
    const shouldDoDeviceVisualCheck = useSelector((state: PersistentDeviceDataRootState) =>
        selectDeviceNeedsManualCheck(state, device),
    );
    // Decided only on mount, because confirming the check on this screen changes the record.
    const [isDeviceVisualCheckSkipped] = useState(!shouldDoDeviceVisualCheck);

    const resetOnboardingAnalytics = useSetAtom(resetOnboardingAnalyticsAtom);

    const { navigateAfterDeviceVisualCheck } = useNavigateAfterDeviceVisualCheck(selectedDeviceKey);

    const handleConfirmButtonPress = () => {
        dispatch(persistentDeviceDataActions.setManualDeviceCheckSuccess({ deviceId }));
        navigateAfterDeviceVisualCheck();
    };

    const handleNeverUsedThisDeviceButtonPress = () => {
        const suspicionCause = 'firmwareAlreadyInstalled';
        navigation.navigate(DeviceOnboardingStackRoutes.SuspiciousDevice, {
            suspicionCause: 'firmwareAlreadyInstalled',
        });

        analytics.report({
            type: events.deviceSetupSecurityCheckEvent.name,
            payload: {
                location: suspicionCause,
            },
        });
    };

    const handleDeviceLooksDifferentButtonPress = () => {
        const suspicionCause = 'deviceLooksDifferent';
        navigation.navigate(DeviceOnboardingStackRoutes.SuspiciousDevice, {
            suspicionCause,
        });

        analytics.report({
            type: events.deviceSetupSecurityCheckEvent.name,
            payload: {
                location: suspicionCause,
            },
        });
    };

    useEffect(() => {
        // Initialized device only passes the interactive device checks, it isn't being set up.
        if (!isDeviceInitialized) {
            resetOnboardingAnalytics();
            analytics.report({
                type: events.deviceSetupStartedEvent.name,
                payload: {
                    osName: Platform.OS,
                    deviceModel,
                },
            });
        }

        // After the analytics reset, as the next step may already update the analytics.
        if (isDeviceVisualCheckSkipped) navigateAfterDeviceVisualCheck();

        // Run only on first render of this screen: report device-setup event, and skip the check if passed.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (isDeviceVisualCheckSkipped) return null;

    const screenHeaderProps = hasDeviceFirmwareInstalled
        ? {
              screenHeaderTitle: (
                  <Translation id="moduleDeviceOnboarding.uninitializedDeviceLandingScreen.firmware.title" />
              ),
              screenHeaderSubtitle: (
                  <Translation id="moduleDeviceOnboarding.uninitializedDeviceLandingScreen.firmware.subtitle" />
              ),
          }
        : {};

    return (
        <DeviceOnboardingScreenWithExitButton {...screenHeaderProps}>
            <VStack justifyContent="space-between" flex={1}>
                <VStack spacing="sp32">
                    <DeviceVisualCheckScreenContent
                        deviceKey={selectedDeviceKey}
                        deviceModel={deviceModel}
                    />
                    <TextButton
                        isUnderlined
                        onPress={handleDeviceLooksDifferentButtonPress}
                        testID="@deviceOnboarding/DeviceVisualCheckScreen/deviceLooksDifferentBtn"
                    >
                        <Translation id="moduleDeviceOnboarding.uninitializedDeviceLandingScreen.lookDifferentLabel" />
                    </TextButton>
                </VStack>
                <VStack spacing="sp12">
                    <Button
                        onPress={handleConfirmButtonPress}
                        testID="@deviceOnboarding/DeviceVisualCheckScreen/confirmBtn"
                    >
                        {hasDeviceFirmwareInstalled ? (
                            <Translation id="moduleDeviceOnboarding.uninitializedDeviceLandingScreen.firmware.button" />
                        ) : (
                            <Translation id="moduleDeviceOnboarding.uninitializedDeviceLandingScreen.noFirmware.button" />
                        )}
                    </Button>
                    {hasDeviceFirmwareInstalled && (
                        <Button
                            intent="neutral"
                            priority="secondary"
                            onPress={handleNeverUsedThisDeviceButtonPress}
                            testID="@deviceOnboarding/DeviceVisualCheckScreen/declineBtn"
                        >
                            <Translation id="moduleDeviceOnboarding.uninitializedDeviceLandingScreen.firmware.noButton" />
                        </Button>
                    )}
                </VStack>
            </VStack>
        </DeviceOnboardingScreenWithExitButton>
    );
};
