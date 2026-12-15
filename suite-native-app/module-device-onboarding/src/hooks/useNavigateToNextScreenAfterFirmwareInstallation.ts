import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDeviceUnavailableCapabilities,
} from '@suite-common/device';
import { selectIsDeviceAuthenticityCheckRequired } from '@suite-common/device-authenticity';
import { type PersistentDeviceDataRootState } from '@suite-common/persistent-device-data';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectThpStep } from '@suite-common/thp';
import {
    type DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { selectDeviceAuthenticityCheckSettings } from '@suite-native/settings';

type NavigationProps = StackToStackCompositeNavigationProps<
    DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    DeviceOnboardingStackParamList
>;

export const useNavigateToNextScreenAfterFirmwareInstallation = (
    deviceKey: DeviceKey | undefined,
) => {
    const navigation = useNavigation<NavigationProps>();

    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const thpStep = useSelector(selectThpStep);
    const deviceUnavailableCapabilities = useSelector((state: DeviceRootState) =>
        selectDeviceUnavailableCapabilities(state, deviceKey),
    );
    const deviceAuthenticityCheckSettings = useSelector(selectDeviceAuthenticityCheckSettings);
    const isDeviceAuthenticityCheckRequired = useSelector((state: PersistentDeviceDataRootState) =>
        selectIsDeviceAuthenticityCheckRequired(state, device, deviceAuthenticityCheckSettings),
    );

    const isDeviceTutorialSupported = !deviceUnavailableCapabilities?.tutorial;

    const navigateToNextScreenAfterFirmwareInstallation = () => {
        if (thpStep === 'BeforeConnectionInfo') {
            navigation.replace(DeviceOnboardingStackRoutes.ThpPairingInfo);
        } else if (isDeviceTutorialSupported) {
            navigation.replace(
                isDeviceAuthenticityCheckRequired
                    ? DeviceOnboardingStackRoutes.DeviceAuthenticity
                    : DeviceOnboardingStackRoutes.DeviceTutorial,
            );
        } else {
            navigation.replace(DeviceOnboardingStackRoutes.CreateOrRecoverCrossroads);
        }
    };

    return { navigateToNextScreenAfterFirmwareInstallation };
};
