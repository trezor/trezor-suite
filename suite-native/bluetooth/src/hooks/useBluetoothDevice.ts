import { useCallback } from 'react';

import { bluetoothActions } from '@suite-common/bluetooth';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import TrezorConnect, { type BluetoothDeviceId } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { bluetoothManager } from '@trezor/transport-native-bluetooth';

import { type BluetoothDevice } from '../types';

type UnpairDeviceProps = {
    bluetoothId?: BluetoothDeviceId;
    onSuccess: () => void;
    onCancel: () => void;
};

export const useBluetoothDevice = () => {
    const { dispatch } = useServices(injectDispatch);

    const connectBluetoothDevice = useCallback(async (device: BluetoothDevice): Promise<void> => {
        await bluetoothManager.connectDevice({
            deviceId: device.id,
        });
    }, []);

    const removeBluetoothDevice = useCallback(
        (device: BluetoothDevice) => {
            dispatch(bluetoothActions.removeKnownDeviceAction({ id: device.id }));
        },
        [dispatch],
    );

    const unpairBluetoothDevice = useCallback(
        async ({ bluetoothId, onSuccess, onCancel }: UnpairDeviceProps): Promise<void> => {
            const result = await requestPrioritizedDeviceAccess(() => TrezorConnect.bleUnpair({}));

            if (!result.success) {
                return;
            }

            const unwrappedResult = result.payload;
            if (unwrappedResult.success || unwrappedResult.error.code === 'Device_Disconnected') {
                dispatch(bluetoothActions.setIsDeviceOsUnpairingRequired(true, { bluetoothId }));
                onSuccess();
            } else if (
                unwrappedResult.error.code === 'Failure_ActionCancelled' ||
                unwrappedResult.error.code === 'Failure_PinCancelled' ||
                unwrappedResult.error.code === 'Method_Interrupted' ||
                unwrappedResult.error.code === 'Method_Cancel'
            ) {
                onCancel();
            }
        },
        [dispatch],
    );

    return {
        connectBluetoothDevice,
        removeBluetoothDevice,
        unpairBluetoothDevice,
    };
};
