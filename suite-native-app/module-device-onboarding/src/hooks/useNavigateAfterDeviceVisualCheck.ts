import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { useSetAtom } from 'jotai';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectHasDeviceFirmwareInstalled,
    selectIsDeviceInitialized,
    selectIsFirmwareUpdateAvailableInSuiteNative,
} from '@suite-common/device';
import { selectIsDeviceAuthenticityCheckRequired } from '@suite-common/device-authenticity';
import { type PersistentDeviceDataRootState } from '@suite-common/persistent-device-data';
import { type DeviceKey } from '@suite-common/suite-types';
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
export const useNavigateAfterDeviceVisualCheck = (deviceKey: DeviceKey | undefined) => {
    const navigation = useNavigation<NavigationProps>();
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isDeviceInitialized = useSelector((state: DeviceRootState) =>
        selectIsDeviceInitialized(state, deviceKey),
    );
    const hasDeviceFirmwareInstalled = useSelector((state: DeviceRootState) =>
        selectHasDeviceFirmwareInstalled(state, deviceKey),
    );
    // Onboarding offers the latest firmware regardless of its staged rollout, same as on desktop.
    const isFirmwareUpdateAvailable = useSelector((state: DeviceRootState) =>
        selectIsFirmwareUpdateAvailableInSuiteNative(state, deviceKey),
    );
    const deviceAuthenticityCheckSettings = useSelector(selectDeviceAuthenticityCheckSettings);
    const isDeviceAuthenticityCheckRequired = useSelector((state: PersistentDeviceDataRootState) =>
        selectIsDeviceAuthenticityCheckRequired(state, device, deviceAuthenticityCheckSettings),
    );
    const updateOnboardingAnalytics = useSetAtom(updateOnboardingAnalyticsAtom);

    const { navigateToNextScreenAfterFirmwareInstallation } =
        useNavigateToNextScreenAfterFirmwareInstallation(deviceKey);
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
