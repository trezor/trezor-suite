import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useSelector } from 'react-redux';

import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { setIsManagerActive } from '../bluetoothSlice';
import { selectBluetoothPermissionStatus } from '../selectors';
import { useBluetoothAlerts } from './useBluetoothAlerts';
import { useBluetoothPermissions } from './useBluetoothPermissions';

export const useBluetoothManager = () => {
    const { requestBluetoothPermission } = useBluetoothPermissions();
    const { showOrHideBluetoothAlert } = useBluetoothAlerts();
    const { dispatch } = useServices(injectDispatch);

    const bluetoothPermissionStatus = useSelector(selectBluetoothPermissionStatus);
    const [hasPermissionBeenRequested, setHasPermissionBeenRequested] = useState(false);

    // This works fine as long as useBluetoothManager is only from one screen.
    useEffect(() => {
        dispatch(setIsManagerActive(true));

        return () => {
            dispatch(setIsManagerActive(false));
        };
    }, [dispatch]);

    useEffect(() => {
        // Auto-request the permission only once when the screen is shown.
        if (bluetoothPermissionStatus === 'denied' && !hasPermissionBeenRequested) {
            requestBluetoothPermission();
            setHasPermissionBeenRequested(true);
        } else {
            showOrHideBluetoothAlert();
        }
    }, [
        bluetoothPermissionStatus,
        hasPermissionBeenRequested,
        requestBluetoothPermission,
        showOrHideBluetoothAlert,
    ]);

    useEffect(() => {
        // Ensure that the right alert is possibly shown again after returning to the app.
        const subscription = AppState.addEventListener('change', nextAppState => {
            if (nextAppState === 'active') {
                showOrHideBluetoothAlert();
            }
        });

        return () => {
            subscription.remove();
        };
    }, [showOrHideBluetoothAlert]);
};
