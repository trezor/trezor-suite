import { type UnknownAction } from '@reduxjs/toolkit';

import { selectKnownDevices } from '@suite-common/bluetooth';
import { deviceActions } from '@suite-common/device';
import { selectPersistentDeviceData } from '@suite-common/persistent-device-data';
import { type Device, TrezorPushNotificationType } from '@trezor/connect';
import { createMiddlewareWithExtraDeps } from '@trezor/redux-utils';

import {
    type ForgetDeviceThunkState,
    deviceWipedFromDeviceThunk,
    forgetDeviceThunk,
} from './deviceThunks';

type PushNotificationMiddlewareState = ForgetDeviceThunkState;

// A locked device and a device in bootloader mode report no id. Their Bluetooth id leads to the
// device id that Suite stored with it.
const selectNotifyingDeviceId = (
    state: PushNotificationMiddlewareState,
    { id, descriptor }: Device,
) => {
    if (id) return id;
    if (descriptor.apiType !== 'bluetooth' || !descriptor.id) return undefined;

    const persistentData = selectPersistentDeviceData(state).find(({ descriptors }) =>
        descriptors.some(d => d.apiType === 'bluetooth' && d.id === descriptor.id),
    );
    const knownDevice = selectKnownDevices(state).find(d => d.id === descriptor.id);

    return persistentData?.device_id ?? knownDevice?.deviceId;
};

// We need extra.thunks.forgetBluetoothDevice in forgetSingleDevicePersistentDataThunk.
export const preparePushNotificationMiddleware = createMiddlewareWithExtraDeps<
    void,
    UnknownAction,
    PushNotificationMiddlewareState
>((action, { next, dispatch, getState }) => {
    if (deviceActions.devicePushNotification.match(action)) {
        const deviceId = selectNotifyingDeviceId(getState(), action.payload.device);
        // Without an id there is nothing to clean up, and it must not be the selected device instead.
        if (deviceId) {
            switch (action.payload.type) {
                case TrezorPushNotificationType.WIPE:
                    dispatch(deviceWipedFromDeviceThunk({ deviceId }));
                    break;
                case TrezorPushNotificationType.UNPAIR:
                    dispatch(forgetDeviceThunk({ deviceId }));
                    break;
                default:
                    break;
            }
        }
    }

    return next(action);
});
