import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectIsDeviceProtectedByPin } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    type RootStackParamList,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';

import { useOnDeviceOnboardingFinishedNavigation } from './useOnDeviceOnboardingFinishedNavigation';

type NavigationProps = StackToStackCompositeNavigationProps<
    DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    RootStackParamList
>;

export const useOnWalletRecapFinishedNavigation = (deviceKey: DeviceKey | undefined) => {
    const navigation = useNavigation<NavigationProps>();

    const isDeviceProtectedByPin = useSelector((state: DeviceRootState) =>
        selectIsDeviceProtectedByPin(state, deviceKey),
    );

    const { onDeviceOnboardingFinishedNavigation } = useOnDeviceOnboardingFinishedNavigation();

    const onWalletRecapFinishedNavigation = useCallback(() => {
        if (isDeviceProtectedByPin) {
            onDeviceOnboardingFinishedNavigation();
        } else {
            navigation.navigate(DeviceOnboardingStackRoutes.CreatePin);
        }
    }, [isDeviceProtectedByPin, navigation, onDeviceOnboardingFinishedNavigation]);

    return { onWalletRecapFinishedNavigation };
};
