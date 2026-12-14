import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsDeviceConnected,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { selectIsDeviceConnectedAndThpUnlocked } from '@suite-native/device';

import { useDeviceReadyEvents } from './useDeviceReadyEvents';

export const useDeviceConnectionGuard = () => {
    const { emitDeviceReadyEvent } = useDeviceReadyEvents();

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    // TODO(device-key): Take the key of the device the guarded flow targets from the caller, so
    // the guard does not depend on which device is selected at mount.
    const [wasDeviceInitiallyConnected] = useState(
        useSelector((state: DeviceRootState) => selectIsDeviceConnected(state, selectedDeviceKey)),
    );
    const isDeviceConnectedAndThpUnlocked = useSelector(selectIsDeviceConnectedAndThpUnlocked);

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
