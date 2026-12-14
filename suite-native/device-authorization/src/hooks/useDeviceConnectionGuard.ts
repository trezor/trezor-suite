import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';

import { type DeviceRootState, selectIsDeviceConnected } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type NativeDeviceRootState,
    selectIsDeviceConnectedAndThpUnlocked,
} from '@suite-native/device';

import { useDeviceReadyEvents } from './useDeviceReadyEvents';

// `deviceKey` names the device the guarded flow targets: the guard waits for that device, whichever
// device is selected.
export const useDeviceConnectionGuard = (deviceKey: DeviceKey | undefined) => {
    const { emitDeviceReadyEvent } = useDeviceReadyEvents();

    const [wasDeviceInitiallyConnected] = useState(
        useSelector((state: DeviceRootState) => selectIsDeviceConnected(state, deviceKey)),
    );
    const isDeviceConnectedAndThpUnlocked = useSelector((state: NativeDeviceRootState) =>
        selectIsDeviceConnectedAndThpUnlocked(state, deviceKey),
    );

    // There are two situations we need to distinguish because of THP devices:
    // 1) Device is already connected => we don't need to show the connection guard.
    // 2) Device is not yet connected => we have to wait for it to be connected and THP unlocked.
    // If we don't do that, TrezorConnect calls get queued behind acquireDeviceThunk() triggered from
    // deviceConnectThunk upon device connection, and that causes UX issues.
    const isDeviceConnectionGuardVisible =
        !wasDeviceInitiallyConnected && !isDeviceConnectedAndThpUnlocked;

    useFocusEffect(
        useCallback(() => {
            if (!isDeviceConnectionGuardVisible) {
                emitDeviceReadyEvent();
            }
        }, [isDeviceConnectionGuardVisible, emitDeviceReadyEvent]),
    );

    return { isDeviceConnectionGuardVisible };
};
