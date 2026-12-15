import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectIsDeviceInitialized,
} from '@suite-common/device';
import { selectIsAnyDeviceCheckRequired } from '@suite-common/device-authenticity';
import { type PersistentDeviceDataRootState } from '@suite-common/persistent-device-data';
import { type DeviceKey } from '@suite-common/suite-types';
import { getDeviceInternalModel } from '@suite-common/suite-utils';
import { selectIsAnyNetworkEnabled } from '@suite-common/wallet-core';
import { type NativeDeviceRootState, selectIsDeviceSetupSupported } from '@suite-native/device';
import {
    AuthorizeDeviceStackRoutes,
    DeviceOnboardingStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';
import { selectDeviceAuthenticityCheckSettings } from '@suite-native/settings';

type NavigationProps = StackToStackCompositeNavigationProps<
    RootStackParamList,
    RootStackRoutes.DeviceCompromisedModal,
    RootStackParamList
>;

/**
 * Functionality to navigate to the appropriate next screen based on the current state, because navigation
 * to the Device Compromised screen can occur inbetween different flows.
 */
export const useCloseDeviceCompromisedScreen = (deviceKey: DeviceKey | undefined) => {
    const navigation = useNavigation<NavigationProps>();
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isDeviceInitialized = useSelector((state: DeviceRootState) =>
        selectIsDeviceInitialized(state, deviceKey),
    );
    const isDeviceSetupSupported = useSelector((state: NativeDeviceRootState) =>
        selectIsDeviceSetupSupported(state, deviceKey),
    );
    const isAnyNetworkEnabled = useSelector(selectIsAnyNetworkEnabled);
    const deviceAuthenticityCheckSettings = useSelector(selectDeviceAuthenticityCheckSettings);
    const doesDeviceNeedInteractiveDeviceChecks = useSelector(
        (state: PersistentDeviceDataRootState) =>
            selectIsAnyDeviceCheckRequired(state, device, deviceAuthenticityCheckSettings),
    );

    const deviceModel = getDeviceInternalModel(device);
    const shouldEnterDeviceOnboarding = isDeviceInitialized
        ? doesDeviceNeedInteractiveDeviceChecks
        : isDeviceSetupSupported;

    const handleClose = () => {
        if (shouldEnterDeviceOnboarding) {
            navigation.popTo(RootStackRoutes.DeviceOnboardingStack, {
                screen: DeviceOnboardingStackRoutes.DeviceVisualCheck,
                params: {
                    deviceModel,
                },
            });
        } else if (!isAnyNetworkEnabled) {
            navigation.popTo(RootStackRoutes.AuthorizeDeviceStack, {
                screen: AuthorizeDeviceStackRoutes.CoinEnablingInit,
            });
        } else {
            navigateToInitialScreen();
        }
    };

    return {
        handleClose,
    };
};
