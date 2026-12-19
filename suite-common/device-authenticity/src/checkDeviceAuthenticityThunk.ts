import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureDisabled,
} from '@suite-common/message-system';
import {
    type PersistentDeviceDataRootState,
    persistentDeviceDataActions,
    selectPersistentDeviceDataById,
} from '@suite-common/persistent-device-data';
import { type StoredAuthenticateDeviceResult } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import TrezorConnect from '@trezor/connect';
import { createThunk } from '@trezor/redux-utils';

import { isDeviceAuthenticityValid } from './utils';

const ACTION_PREFIX = '@device-authenticity';

type CheckDeviceAuthenticityThunkParams = {
    allowDebugKeys: boolean;
    skipSuccessToast?: boolean;
};

export type CheckDeviceAuthenticityThunkState = DeviceRootState &
    MessageSystemRootState &
    PersistentDeviceDataRootState;

export const checkDeviceAuthenticityThunk = createThunk<
    StoredAuthenticateDeviceResult,
    CheckDeviceAuthenticityThunkParams,
    {
        rejectValue: StoredAuthenticateDeviceResult;
        state: CheckDeviceAuthenticityThunkState;
    }
>(
    `${ACTION_PREFIX}/checkDeviceAuthenticity`,
    async (
        { allowDebugKeys, skipSuccessToast },
        { dispatch, getState, fulfillWithValue, rejectWithValue },
    ) => {
        const device = selectSelectedDevice(getState());
        if (!device) {
            throw new Error('device is not connected');
        }

        // The model persisted on the first connection of this device id is the one that DAC verifies.
        const expectedDeviceModel = selectPersistentDeviceDataById(
            getState(),
            device.id,
        )?.internal_model;
        // Without it, nothing is stored, so the model stays unverified.
        if (expectedDeviceModel === undefined) {
            dispatch(
                notificationsActions.addToast({
                    type: 'error',
                    error: 'Unable to validate device: missing device data',
                }),
            );

            return rejectWithValue(undefined);
        }

        const result = await TrezorConnect.authenticateDevice({
            device: { path: device.path },
            expectedDeviceModel,
            allowDebugKeys,
        });

        // error from the TrezorConnect call itself (e.g. device cannot perform the check)
        if (!result.success) {
            dispatch(
                notificationsActions.addToast({
                    type: 'error',
                    error: `Unable to validate device: ${result.error.message}`,
                }),
            );
            const isDeviceBootloaderUnlocked = device?.features?.bootloader_locked !== true;
            const storedResult = isDeviceBootloaderUnlocked
                ? // error can be because bootloader is unlocked (definite cause of failure, should persist)
                  { valid: false, error: result.error.message }
                : // or internal error (then skip the check by storing undefined)
                  undefined;
            dispatch(
                persistentDeviceDataActions.setDeviceAuthenticityResult({
                    deviceId: device.id,
                    result: storedResult,
                }),
            );

            return rejectWithValue(storedResult);
        }
        const isOptigaRemotelyDisabled = selectIsFeatureDisabled(
            getState(),
            Feature.deviceAuthenticityCheckOptiga,
        );
        const isTropicRemotelyDisabled = selectIsFeatureDisabled(
            getState(),
            Feature.deviceAuthenticityCheckTropic,
        );
        const isMCURemotelyDisabled = selectIsFeatureDisabled(
            getState(),
            Feature.deviceAuthenticityCheckMCU,
        );
        const isOverallValid = isDeviceAuthenticityValid({
            result: result.payload,
            isOptigaRemotelyDisabled,
            isTropicRemotelyDisabled,
            isMCURemotelyDisabled,
        });
        const storedResult = { valid: isOverallValid, ...result.payload };

        // successful TrezorConnect call, but the signature authenticity validation failed
        if (!isOverallValid) {
            // to keep the notification short, display only the first error that failed
            const error =
                result.payload.overallError ??
                result.payload.optigaResult.error ??
                result.payload.tropicResult?.error ??
                result.payload.mcuResult?.error;
            dispatch(
                notificationsActions.addToast({
                    type: 'device-authenticity-error',
                    error: `Device is not authentic: ${error}`,
                }),
            );

            dispatch(
                persistentDeviceDataActions.setDeviceAuthenticityResult({
                    deviceId: device.id,
                    result: storedResult,
                }),
            );

            return rejectWithValue(storedResult);
        }

        // successful TrezorConnect call and signature is authentic
        if (!skipSuccessToast) {
            dispatch(notificationsActions.addToast({ type: 'device-authenticity-success' }));
        }
        dispatch(
            persistentDeviceDataActions.setDeviceAuthenticityResult({
                deviceId: device.id,
                result: storedResult,
            }),
        );

        return fulfillWithValue(storedResult);
    },
);
