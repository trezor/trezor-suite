import { createAction } from '@reduxjs/toolkit';

import type { AcquiredDevice, ButtonRequest, TrezorDevice } from '@suite-common/suite-types';
import {
    DEVICE,
    type DecodedTrezorPushNotification,
    type Device,
    type DeviceState,
    type DeviceUniquePath,
    type StaticSessionId,
} from '@trezor/connect';
import { type SerializedError } from '@trezor/connect-common/src/constants/errors';
import { type Err } from '@trezor/type-utils';

import { DEVICE_MODULE_PREFIX } from './deviceConstants';

export type DeviceConnectActionPayload = {
    device: Device;
};

export type DeviceStateActionPayload = {
    device: AcquiredDevice;
    state: DeviceState & { staticSessionId: StaticSessionId };
    useEmptyPassphrase: boolean;
};

const connectDevice = createAction(DEVICE.CONNECT, (payload: DeviceConnectActionPayload) => ({
    payload,
}));

const createDeviceInstance = createAction(
    `${DEVICE_MODULE_PREFIX}/createDeviceInstance`,
    (payload: { device: TrezorDevice }) => ({ payload }),
);

const connectUnacquiredDevice = createAction(
    DEVICE.CONNECT_UNACQUIRED,
    (payload: DeviceConnectActionPayload) => ({
        payload,
    }),
);

const deviceChanged = createAction(DEVICE.CHANGED, (payload: Device) => ({
    payload,
}));

// Connect has a call on the device, also while the call waits for it.
const deviceCallStart = createAction(DEVICE.CALL_START, (payload: Device) => ({
    payload,
}));

// The call has freed the device, right before it answers.
const deviceCallEnd = createAction(DEVICE.CALL_END, (payload: Device) => ({
    payload,
}));

const devicePushNotification = createAction(
    DEVICE.TREZOR_PUSH_NOTIFICATION,
    (payload: DecodedTrezorPushNotification & { device: Device }) => ({
        payload,
    }),
);

const setDeviceState = createAction(
    `${DEVICE_MODULE_PREFIX}/set-device-state`,
    (payload: DeviceStateActionPayload) => ({ payload }),
);

const addAuthorizedDevice = createAction(
    `${DEVICE_MODULE_PREFIX}/addAuthorizedDevice`,
    (payload: DeviceStateActionPayload) => ({ payload }),
);

const deviceDisconnect = createAction(DEVICE.DISCONNECT, (payload: TrezorDevice) => ({
    payload,
}));

const setRememberDevice = createAction(
    `${DEVICE_MODULE_PREFIX}/setRememberDevice`,
    (payload: { device: TrezorDevice; remember: boolean }) => ({ payload }),
);

const setTemporaryRememberedDevice = createAction(
    `${DEVICE_MODULE_PREFIX}/setTemporaryRememberedDevice`,
    (payload: { device: TrezorDevice; temporaryRemember: boolean }) => ({ payload }),
);

const forgetDevice = createAction(
    `${DEVICE_MODULE_PREFIX}/forgetDevice`,
    (payload: { device: TrezorDevice }) => ({ payload }),
);

const addButtonRequest = createAction(
    `${DEVICE_MODULE_PREFIX}/addButtonRequest`,
    (payload: { path: DeviceUniquePath; buttonRequest: ButtonRequest }) => ({ payload }),
);

/**
 * The device has moved on from a prompt it showed within a Connect call. Connect sends no event for
 * that, only one `CLOSE_UI_WINDOW` at the end of the whole call, so a flow that keeps the next
 * prompt of its call to itself reports it. The desktop device modal drops the prompt of that call
 * if it still shows it, whatever its `preserve` flags say: those belong to the transaction review.
 */
const devicePromptAnswered = createAction(
    `${DEVICE_MODULE_PREFIX}/devicePromptAnswered`,
    (payload: { callId: string }) => ({ payload }),
);

const requestDeviceReconnect = createAction(`${DEVICE_MODULE_PREFIX}/requestDeviceReconnect`);

type SelectDeviceMeta = {
    isNewlyConnected?: boolean;
};

const selectDevice = createAction(
    `${DEVICE_MODULE_PREFIX}/selectDevice`,
    (payload?: TrezorDevice, { isNewlyConnected = false }: SelectDeviceMeta = {}) => ({
        payload,
        meta: {
            isNewlyConnected,
        },
    }),
);

const updateSelectedDevice = createAction(
    `${DEVICE_MODULE_PREFIX}/updateSelectedDevice`,
    (payload: TrezorDevice) => ({ payload }),
);

// `path` is optional: a call can fail or be cancelled before it reaches a device.
const removeButtonRequests = createAction(
    `${DEVICE_MODULE_PREFIX}/removeButtonRequests`,
    (payload: { path?: DeviceUniquePath }) => ({
        payload,
    }),
);

const dismissFirmwareAuthenticityCheck = createAction(
    `${DEVICE_MODULE_PREFIX}/dismissFirmwareAuthenticityCheck`,
    (payload: string) => ({ payload }),
);

const dismissDiscoveryEntropyCheck = createAction(
    `${DEVICE_MODULE_PREFIX}/dismissDiscoveryEntropyCheck`,
    (payload: string) => ({ payload }),
);

const setDiscovered = createAction(
    `${DEVICE_MODULE_PREFIX}/setDiscovered`,
    (staticSessionId: StaticSessionId, success: boolean) => ({
        payload: { staticSessionId, success },
    }),
);

// Use in tests only! See deviceReducer for the property definition.
const setSimulatedEntropyCheckFail = createAction(
    `${DEVICE_MODULE_PREFIX}/setSimulatedEntropyCheckFail`,
    (payload: Err<SerializedError>) => ({ payload }),
);

export const deviceActions = {
    connectDevice,
    createDeviceInstance,
    connectUnacquiredDevice,
    deviceChanged,
    deviceCallStart,
    deviceCallEnd,
    setDeviceState,
    addAuthorizedDevice,
    deviceDisconnect,
    dismissFirmwareAuthenticityCheck,
    dismissDiscoveryEntropyCheck,
    setRememberDevice,
    setTemporaryRememberedDevice,
    forgetDevice,
    addButtonRequest,
    devicePromptAnswered,
    requestDeviceReconnect,
    selectDevice,
    updateSelectedDevice,
    removeButtonRequests,
    setDiscovered,
    devicePushNotification,
    setSimulatedEntropyCheckFail,
};
