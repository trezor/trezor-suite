import { shallowEqual } from 'react-redux';

import {
    selectAdapterStatus,
    selectAutoConnectPolicy,
    selectIsDeviceOsUnpairingRequired,
    selectKnownDevices,
    selectNearbyDevices,
} from '@suite-common/bluetooth';
import {
    type DeviceRootState,
    selectDeviceId,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { type NativeBluetoothRootState } from './bluetoothSlice';
import { type BluetoothDevice } from './types';

const createMemoizedSelector = createWeakMapSelector.withTypes<
    NativeBluetoothRootState & DeviceRootState
>();

export const selectBluetoothAutoConnectPolicy = (state: NativeBluetoothRootState) =>
    selectAutoConnectPolicy(state);

export const selectBluetoothPermissionStatus = (state: NativeBluetoothRootState) =>
    state.bluetooth.permissionStatus;

export const selectBluetoothAdapterStatus = (state: NativeBluetoothRootState) =>
    selectAdapterStatus(state);

export const selectKnownBluetoothDevices = (state: NativeBluetoothRootState) =>
    selectKnownDevices(state);

export const selectKnownBluetoothDeviceIds = createMemoizedSelector(
    [selectKnownBluetoothDevices],
    knownBluetoothDevices => knownBluetoothDevices.map(device => device.id),
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

export const selectHasKnownBluetoothDevices = createMemoizedSelector(
    [selectKnownBluetoothDevices],
    knownBluetoothDevices => knownBluetoothDevices.length > 0,
);

export const selectNearbyBluetoothDevices = (state: NativeBluetoothRootState) =>
    selectNearbyDevices(state);

export const selectNearbyPairableBluetoothDevices = createMemoizedSelector(
    [
        selectNearbyBluetoothDevices,
        (state: NativeBluetoothRootState, knownBluetoothDevices?: BluetoothDevice[]) =>
            knownBluetoothDevices ?? selectKnownBluetoothDevices(state),
    ],
    (nearbyBluetoothDevices, knownBluetoothDevices) =>
        returnStableArrayIfEmpty(
            nearbyBluetoothDevices.filter(
                ({ id, manufacturerData }) =>
                    knownBluetoothDevices.every(knownDevice => knownDevice.id !== id) &&
                    manufacturerData.filterPolicy?.pairing === true,
            ),
        ),
);

export const selectKnownConnectableBluetoothDevices = createMemoizedSelector(
    [selectNearbyBluetoothDevices, selectKnownBluetoothDevices, selectBluetoothAutoConnectPolicy],
    (nearbyBluetoothDevices, knownBluetoothDevices, autoConnectPolicy) =>
        returnStableArrayIfEmpty(
            nearbyBluetoothDevices.filter(
                ({ id, manufacturerData, connectionStatus }) =>
                    knownBluetoothDevices.some(knownDevice => knownDevice.id === id) &&
                    autoConnectPolicy[id]?.type !== 'autoconnect-disabled' &&
                    manufacturerData.filterPolicy?.pairing !== true &&
                    connectionStatus.type === 'disconnected',
            ),
        ),
);

export const selectIsBluetoothDeviceOsUnpairingRequired = (state: NativeBluetoothRootState) =>
    Boolean(selectIsDeviceOsUnpairingRequired(state)?.isRequired);

export const selectIsKnownBluetoothDevice = createMemoizedSelector(
    // TODO(device-key): Take a device key parameter, so useForgetDevice can name the device it
    // forgets instead of relying on the selection.
    [selectKnownBluetoothDevices, state => selectDeviceId(state, selectSelectedDeviceKey(state))],
    (knownBluetoothDevices, deviceId) =>
        knownBluetoothDevices.some(knownDevice => knownDevice.deviceId === deviceId),
);
