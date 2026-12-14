import { AppState, Platform } from 'react-native';
import { openSettings } from 'react-native-permissions';

import { getDefaultStore } from 'jotai';

import { events } from '@suite-common/analytics';
import { hideAlertAtom, showAlertAtom } from '@suite-native/alerts';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import { addToastAtom } from '@suite-native/toasts';
import { type GetTrezorConnectDep } from '@trezor/connect';
import { toGetter } from '@trezor/dependency-injection';
import { type DispatchDep } from '@trezor/redux-utils';
import { type BluetoothManager } from '@trezor/transport-native-bluetooth';

import { queryBluetoothPermission } from './bluetoothPermissions';
import { openBluetoothSettings, openLocationServicesSettings } from './bluetoothSettings';
import { type NativeBluetoothRootState } from './bluetoothSlice';
import { type BluetoothAlertsDep, createBluetoothAlerts } from './createBluetoothAlerts';
import { type BluetoothServiceDep, createBluetoothService } from './createBluetoothService';
import {
    type UnpairBluetoothDeviceDep,
    createUnpairBluetoothDevice,
} from './createUnpairBluetoothDevice';
import { selectBluetoothDiscovery, selectIsKnownBluetoothDeviceById } from './selectors';

type BluetoothCompositionRootDeps = DispatchDep &
    NativeAnalyticsDep &
    GetTrezorConnectDep<'bleUnpair'> & {
        getState: () => NativeBluetoothRootState;
        subscribe: (listener: () => void) => () => void;
        bluetoothManager: BluetoothManager;
    };

export const createBluetoothCompositionRoot = (
    deps: BluetoothCompositionRootDeps,
): BluetoothServiceDep & BluetoothAlertsDep & UnpairBluetoothDeviceDep => {
    const bluetoothService = createBluetoothService({
        dispatch: deps.dispatch,
        getDiscovery: toGetter(deps.getState, selectBluetoothDiscovery),
        isKnownDevice: id => selectIsKnownBluetoothDeviceById(deps.getState(), id),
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
    const store = getDefaultStore();

    return {
        bluetoothService,
        bluetoothAlerts: createBluetoothAlerts({
            dispatch: deps.dispatch,
            isIos: Platform.OS === 'ios',
            showAlert: alert => store.set(showAlertAtom, alert),
            hideAlert: type => store.set(hideAlertAtom, type),
            showToast: toast => store.set(addToastAtom, toast),
            requestPermission: bluetoothService.requestPermission,
            openSettings,
            openBluetoothSettings,
            openLocationServicesSettings,
        }),
        unpairBluetoothDevice: createUnpairBluetoothDevice({
            dispatch: deps.dispatch,
            getTrezorConnect: deps.getTrezorConnect,
            requestPrioritizedDeviceAccess,
        }),
    };
};
