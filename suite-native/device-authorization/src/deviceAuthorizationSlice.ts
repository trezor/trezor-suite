import { createSlice } from '@reduxjs/toolkit';

import {
    type DeviceRootState,
    selectDeviceKeyByPath,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type DeviceUniquePath, UI_EVENTS, UI_REQUESTS } from '@trezor/connect';

import {
    isFlowEndingButtonRequest,
    isPassphraseButtonRequestCode,
    isPassphraseRequest,
    isPinButtonRequestCode,
    isSuiteSyncButtonRequest,
} from './utils';

export enum DeviceAuthorizationStep {
    Idle = 'Idle', // Default state, AuthorizeDeviceStack should not be focused.

    // Custom continue on your trezor
    PinRequested = 'PinRequested',
    PassphraseRequested = 'PassphraseRequested',

    // Default continue on your trezor
    ContinueOnTrezorRequested = 'ContinueOnTrezorRequested',
}

export type DeviceAuthorizationState = {
    deviceAuthorizationStep: DeviceAuthorizationStep;
    passphraseRequestId?: string;
    // The device that asks for the passphrase, which need not be the selected one.
    passphraseRequestDevicePath?: DeviceUniquePath;
    pinRequestId?: string;
};

export type DeviceAuthorizationRootState = {
    deviceAuthorization: DeviceAuthorizationState;
};

export const deviceAuthorizationInitialState: DeviceAuthorizationState = {
    deviceAuthorizationStep: DeviceAuthorizationStep.Idle,
};

export const deviceAuthorizationSlice = createSlice({
    name: 'deviceAuthorization',
    initialState: deviceAuthorizationInitialState,
    reducers: {},
    extraReducers: builder => {
        builder
            .addCase(UI_REQUESTS.REQUEST_PIN, (state, action) => {
                state.deviceAuthorizationStep = DeviceAuthorizationStep.PinRequested;
                state.pinRequestId = (action as typeof action & { requestId?: string }).requestId;
            })
            .addCase(UI_REQUESTS.REQUEST_PASSPHRASE, (state, action) => {
                state.passphraseRequestId = (
                    action as typeof action & { requestId?: string }
                ).requestId;
                state.passphraseRequestDevicePath = isPassphraseRequest(action)
                    ? action.payload?.device?.path
                    : undefined;
                if (isPassphraseRequest(action) && action.payload?.device?.state?.staticSessionId) {
                    state.deviceAuthorizationStep = DeviceAuthorizationStep.PassphraseRequested;
                } else if (state.deviceAuthorizationStep === DeviceAuthorizationStep.PinRequested) {
                    // If pin was requested for new passphrase wallet, we can't wait for close window to reset the state
                    // and need to do it here so we go from device authorization to passphrase flow (for wallet creation).
                    state.deviceAuthorizationStep = DeviceAuthorizationStep.Idle;
                }
            })
            .addCase(UI_EVENTS.CLOSE_UI_WINDOW, state => {
                state.deviceAuthorizationStep = DeviceAuthorizationStep.Idle;
                state.passphraseRequestId = undefined;
                state.passphraseRequestDevicePath = undefined;
                state.pinRequestId = undefined;
            })
            .addCase(UI_EVENTS.BUTTON_REQUEST, (state, action) => {
                if (isPinButtonRequestCode(action)) {
                    state.deviceAuthorizationStep = DeviceAuthorizationStep.PinRequested;
                } else if (isSuiteSyncButtonRequest(action)) {
                    state.deviceAuthorizationStep =
                        DeviceAuthorizationStep.ContinueOnTrezorRequested;
                } else if (isFlowEndingButtonRequest(action)) {
                    state.deviceAuthorizationStep = DeviceAuthorizationStep.Idle;
                }
            })
            // This matcher is specific for THP flow when:
            // 1. You have pin locked TS7 and try to open passphrase
            // 2. You enter passphrase but PIN pops up
            // 3. After pin is succesfully entered, we receive next step passphrase button request so we reset to Idle so passphrase module gets focused.
            .addMatcher(isPassphraseButtonRequestCode, (state, action) => {
                if (
                    !action.payload.device.state &&
                    state.deviceAuthorizationStep === DeviceAuthorizationStep.PinRequested
                ) {
                    state.deviceAuthorizationStep = DeviceAuthorizationStep.Idle;
                }
            });
    },
});

export const selectDeviceAuthorizationStep = (state: DeviceAuthorizationRootState) =>
    state.deviceAuthorization.deviceAuthorizationStep;

export const selectDeviceRequestedPin = (state: DeviceAuthorizationRootState) =>
    selectDeviceAuthorizationStep(state) === DeviceAuthorizationStep.PinRequested;

export const selectPassphraseRequestId = (state: DeviceAuthorizationRootState) =>
    state.deviceAuthorization.passphraseRequestId;

// The key of the device that asks for the passphrase. Connect can ask a device that is not
// selected; with no request pending the passphrase screens work with the selected device.
export const selectPassphraseRequestDeviceKey = (
    state: DeviceAuthorizationRootState & DeviceRootState,
) =>
    selectDeviceKeyByPath(state, state.deviceAuthorization.passphraseRequestDevicePath) ??
    selectSelectedDeviceKey(state);

export const selectPinRequestId = (state: DeviceAuthorizationRootState) =>
    state.deviceAuthorization.pinRequestId;

export const deviceAuthorizationReducer = deviceAuthorizationSlice.reducer;
