import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsDeviceThpLocked,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { selectThpAutoconnectStep, selectThpStep } from '@suite-common/thp';
import { useOnThpPairingCanceled } from '@suite-native/device-authorization';
import { useNavigateToInitialScreen } from '@suite-native/navigation';

export const useThpScreenDismissal = () => {
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const thpStep = useSelector(selectThpStep);
    const thpAutoconnectStep = useSelector(selectThpAutoconnectStep);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceThpLocked = useSelector((state: DeviceRootState) =>
        selectIsDeviceThpLocked(state, selectedDeviceKey),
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
