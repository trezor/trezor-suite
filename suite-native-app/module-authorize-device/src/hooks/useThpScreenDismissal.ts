import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';

import { type DeviceRootState, selectIsDeviceThpLocked } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectThpAutoconnectStep, selectThpStep } from '@suite-common/thp';
import { useOnThpPairingCanceled } from '@suite-native/device-authorization';
import { useNavigateToInitialScreen } from '@suite-native/navigation';

export const useThpScreenDismissal = (deviceKey: DeviceKey | undefined) => {
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const thpStep = useSelector(selectThpStep);
    const thpAutoconnectStep = useSelector(selectThpAutoconnectStep);
    const isDeviceThpLocked = useSelector((state: DeviceRootState) =>
        selectIsDeviceThpLocked(state, deviceKey),
    );

    useOnThpPairingCanceled(navigateToInitialScreen);

    useFocusEffect(
        useCallback(() => {
            if (thpStep === null && thpAutoconnectStep === null && !isDeviceThpLocked) {
                navigateToInitialScreen();
            }
        }, [thpStep, thpAutoconnectStep, isDeviceThpLocked, navigateToInitialScreen]),
    );
};
