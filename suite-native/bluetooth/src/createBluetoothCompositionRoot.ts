import { AppState, Platform } from 'react-native';
import { openSettings } from 'react-native-permissions';

import { events } from '@suite-common/analytics';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import { type GetTrezorConnectDep } from '@trezor/connect';
import { toGetter } from '@trezor/dependency-injection';
import { type DispatchDep } from '@trezor/redux-utils';
import { type BluetoothManagerDep } from '@trezor/transport-native-bluetooth';

import { queryBluetoothPermission } from './bluetoothPermissions';
import { openBluetoothSettings, openLocationServicesSettings } from './bluetoothSettings';
import { type NativeBluetoothRootState } from './bluetoothSlice';
import { createAndroidBluetoothPlatformAlerts } from './createAndroidBluetoothPlatformAlerts';
import {
    type BluetoothAlertsDep,
    type BluetoothFeedbackDeps,
    createBluetoothAlerts,
} from './createBluetoothAlerts';
import { type BluetoothServiceDep, createBluetoothService } from './createBluetoothService';
import { createIosBluetoothPlatformAlerts } from './createIosBluetoothPlatformAlerts';
import {
    type UnpairBluetoothDeviceDep,
    createUnpairBluetoothDevice,
} from './createUnpairBluetoothDevice';
import {
    selectBluetoothDiscovery,
    selectIsKnownBluetoothDeviceById,
    selectIsStaleNearbyBluetoothDevice,
} from './selectors';

type BluetoothCompositionRootDeps = DispatchDep &
    NativeAnalyticsDep &
    BluetoothManagerDep &
    GetTrezorConnectDep<'bleUnpair'> &
    BluetoothFeedbackDeps & {
        getState: () => NativeBluetoothRootState;
        subscribe: (listener: () => void) => () => void;
    };

export const createBluetoothCompositionRoot = (
    deps: BluetoothCompositionRootDeps,
): BluetoothServiceDep & BluetoothAlertsDep & UnpairBluetoothDeviceDep => {
    const bluetoothService = createBluetoothService({
        dispatch: deps.dispatch,
        getDiscovery: toGetter(deps.getState, selectBluetoothDiscovery),
        isKnownDevice: id => selectIsKnownBluetoothDeviceById(deps.getState(), id),
        isStaleDevice: id => selectIsStaleNearbyBluetoothDevice(deps.getState(), id),
        subscribe: deps.subscribe,
        bluetoothManager: deps.bluetoothManager,
        queryPermission: queryBluetoothPermission,
        reportDevicePaired: () =>
            deps.analytics.report({ type: events.deviceConnectionDevicePairedEvent.name }),
        observeAppActivity: listener => {
            const subscription = AppState.addEventListener('change', state =>
                listener(state === 'active'),
            );
            listener(AppState.currentState === 'active');

            return () => subscription.remove();
        },
    });

    const bluetoothPlatformAlerts =
        Platform.OS === 'ios'
            ? createIosBluetoothPlatformAlerts()
            : createAndroidBluetoothPlatformAlerts({ openBluetoothSettings });

    return {
        bluetoothService,
        bluetoothAlerts: createBluetoothAlerts({
            dispatch: deps.dispatch,
            bluetoothPlatformAlerts,
            showAlert: deps.showAlert,
            hideAlert: deps.hideAlert,
            showToast: deps.showToast,
            requestPermission: bluetoothService.requestPermission,
            openSettings,
            openLocationServicesSettings,
        }),
        unpairBluetoothDevice: createUnpairBluetoothDevice({
            dispatch: deps.dispatch,
            getTrezorConnect: deps.getTrezorConnect,
            requestPrioritizedDeviceAccess,
        }),
    };
};
