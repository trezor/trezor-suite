import {
    selectAdapterStatus,
    selectAutoConnectPolicy,
    selectIsDeviceOsUnpairingRequired,
    selectKnownDevices,
    selectNearbyDevices,
} from '@suite-common/bluetooth';
import { type DeviceRootState, selectDeviceId } from '@suite-common/device';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { type DeviceId } from '@trezor/transport-native-bluetooth';

import { type NativeBluetoothRootState } from './bluetoothSlice';
import { type BluetoothDevice } from './types';

const createMemoizedSelector = createWeakMapSelector.withTypes<
    NativeBluetoothRootState & DeviceRootState
>();

export const selectBluetoothPermissionStatus = (state: NativeBluetoothRootState) =>
    state.bluetooth.permissionStatus;

export const selectBluetoothAdapterStatus = (state: NativeBluetoothRootState) =>
    selectAdapterStatus(state);

export const selectKnownBluetoothDevices = (state: NativeBluetoothRootState) =>
    selectKnownDevices(state);

export const selectHasKnownBluetoothDevices = createMemoizedSelector(
    [selectKnownBluetoothDevices],
    knownBluetoothDevices => knownBluetoothDevices.length > 0,
);

export const selectIsKnownBluetoothDeviceById = createMemoizedSelector(
    [selectKnownBluetoothDevices, (_: NativeBluetoothRootState, id: DeviceId) => id],
    (knownBluetoothDevices, id) => knownBluetoothDevices.some(device => device.id === id),
);

export const selectNearbyBluetoothDevices = (state: NativeBluetoothRootState) =>
    selectNearbyDevices(state);

export const selectIsStaleNearbyBluetoothDevice = (state: NativeBluetoothRootState, id: DeviceId) =>
    selectNearbyBluetoothDevices(state).some(device => device.id === id && device.isStale === true);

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
    [selectNearbyBluetoothDevices, selectKnownBluetoothDevices, selectAutoConnectPolicy],
    (nearbyBluetoothDevices, knownBluetoothDevices, autoConnectPolicy) =>
        returnStableArrayIfEmpty(
            nearbyBluetoothDevices.filter(
                ({ id, manufacturerData, connectionStatus, isStale }) =>
                    knownBluetoothDevices.some(knownDevice => knownDevice.id === id) &&
                    autoConnectPolicy[id]?.type !== 'autoconnect-disabled' &&
                    manufacturerData.filterPolicy?.pairing !== true &&
                    connectionStatus.type === 'disconnected' &&
                    !isStale,
            ),
        ),
);

export const selectBluetoothDiscovery = createMemoizedSelector(
    [
        selectBluetoothPermissionStatus,
        selectBluetoothAdapterStatus,
        selectHasKnownBluetoothDevices,
        selectKnownConnectableBluetoothDevices,
    ],
    (permission, adapter, hasKnownDevices, connectableDevices) => ({
        permission,
        adapter,
        hasKnownDevices,
        connectableDevices,
    }),
);

export const selectIsBluetoothDeviceOsUnpairingRequired = (state: NativeBluetoothRootState) =>
    Boolean(selectIsDeviceOsUnpairingRequired(state)?.isRequired);

export const selectIsKnownBluetoothDevice = createMemoizedSelector(
    [selectKnownBluetoothDevices, selectDeviceId],
    (knownBluetoothDevices, deviceId) =>
        knownBluetoothDevices.some(knownDevice => knownDevice.deviceId === deviceId),
);
