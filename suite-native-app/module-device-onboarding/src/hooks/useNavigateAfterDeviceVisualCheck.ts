import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { useSetAtom } from 'jotai';

import {
    type DeviceRootState,
    selectHasDeviceFirmwareInstalled,
    selectIsDeviceInitialized,
    selectIsFirmwareUpdateAvailableInSuiteNative,
    selectSelectedDevice,
} from '@suite-common/device';
import { selectIsDeviceAuthenticityCheckRequired } from '@suite-common/device-authenticity';
import { type PersistentDeviceDataRootState } from '@suite-common/persistent-device-data';
import {
    type DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    type RootStackParamList,
    type StackToStackCompositeNavigationProps,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';
import { selectDeviceAuthenticityCheckSettings } from '@suite-native/settings';

import { useNavigateToNextScreenAfterFirmwareInstallation } from './useNavigateToNextScreenAfterFirmwareInstallation';
import { updateOnboardingAnalyticsAtom } from '../../atoms';

type NavigationProps = StackToStackCompositeNavigationProps<
    DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes.DeviceVisualCheck,
    RootStackParamList
>;

/**
 * Navigation to the next step once the Device Visual Check has been passed, either just now or previously.
 */
export const useNavigateAfterDeviceVisualCheck = () => {
    const navigation = useNavigation<NavigationProps>();
    // Onboarding follows the selection on purpose. The device being set up is not remembered, so
    // its entry is removed when it disconnects (firmware installation, wipe) and the reconnected
    // device is a new entry with a new key: a key kept for the whole flow would stop naming it.
    const device = useSelector(selectSelectedDevice);
    const isDeviceInitialized = useSelector((state: DeviceRootState) =>
        selectIsDeviceInitialized(state, device?.key),
    );
    const hasDeviceFirmwareInstalled = useSelector((state: DeviceRootState) =>
        selectHasDeviceFirmwareInstalled(state, device?.key),
    );
    // Onboarding offers the latest firmware regardless of its staged rollout, same as on desktop.
    const isFirmwareUpdateAvailable = useSelector((state: DeviceRootState) =>
        selectIsFirmwareUpdateAvailableInSuiteNative(state, device?.key),
    );
    const deviceAuthenticityCheckSettings = useSelector(selectDeviceAuthenticityCheckSettings);
    const isDeviceAuthenticityCheckRequired = useSelector((state: PersistentDeviceDataRootState) =>
        selectIsDeviceAuthenticityCheckRequired(state, device, deviceAuthenticityCheckSettings),
    );
    const updateOnboardingAnalytics = useSetAtom(updateOnboardingAnalyticsAtom);

    const { navigateToNextScreenAfterFirmwareInstallation } =
        useNavigateToNextScreenAfterFirmwareInstallation();
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const navigateAfterDeviceVisualCheck = () => {
        if (isDeviceInitialized) {
            if (isDeviceAuthenticityCheckRequired) {
                navigation.replace(DeviceOnboardingStackRoutes.DeviceAuthenticity);
            } else {
                navigateToInitialScreen();
            }

            return;
        }

        if (!hasDeviceFirmwareInstalled) {
            // Device Visual Check has a 2nd step for devices without firmware (fresh or factory-reset).
            navigation.replace(DeviceOnboardingStackRoutes.PackagingVisualCheck);

            return;
        }

        if (isFirmwareUpdateAvailable) {
            navigation.replace(DeviceOnboardingStackRoutes.ConfirmFirmwareUpdate);

            return;
        }

        // If user already has the latest firmware installed, skip this update screen and navigate to device auth-check directly.
        updateOnboardingAnalytics({
            firmware: 'up-to-date',
        });
        navigateToNextScreenAfterFirmwareInstallation();
    };

    return { navigateAfterDeviceVisualCheck };
};
