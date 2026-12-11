import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsDeviceProtectedByPin,
    selectSelectedDeviceKey,
} from '@suite-common/device';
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

export const useOnWalletRecapFinishedNavigation = () => {
    const navigation = useNavigation<NavigationProps>();

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceProtectedByPin = useSelector((state: DeviceRootState) =>
        selectIsDeviceProtectedByPin(state, selectedDeviceKey),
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
