import {
    type DeviceRootState,
    selectDeviceFirmwareRevision,
    selectDeviceFirmwareVersion,
    selectDeviceInternalModel,
    selectIsDeviceProtectedByPassphrase,
    selectIsPortfolioTrackerDevice,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { getSuiteVersion } from '@trezor/env-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { HELP_CENTER_WHAT_IS_TREZOR_SUITE_URL, withOpenChat, withUtmParams } from '@trezor/urls';

import { type SupportChatUtmParams } from './types';

const createMemoizedSelector = createWeakMapSelector.withTypes<DeviceRootState>();

export const selectSupportChatUrl = createMemoizedSelector(
    [
        (state: DeviceRootState) =>
            selectDeviceInternalModel(state, selectSelectedDeviceKey(state)),
        (state: DeviceRootState) =>
            selectDeviceFirmwareVersion(state, selectSelectedDeviceKey(state)),
        (state: DeviceRootState) =>
            selectDeviceFirmwareRevision(state, selectSelectedDeviceKey(state)),
        (state: DeviceRootState) =>
            selectIsDeviceProtectedByPassphrase(state, selectSelectedDeviceKey(state)),
        (state: DeviceRootState) =>
            selectIsPortfolioTrackerDevice(state, selectSelectedDeviceKey(state)),
        (_state, isSystemInfoShared) => isSystemInfoShared,
    ],
    (
        deviceModel,
        firmwareVersion,
        firmwareRevision,
        isDeviceProtectedByPassphrase,
        isPortfolioTrackerDevice,
        isSystemInfoShared,
    ) => {
        const supportChatUrl = withOpenChat(HELP_CENTER_WHAT_IS_TREZOR_SUITE_URL);

        if (!isSystemInfoShared) {
            return supportChatUrl;
        }

        const deviceUtmParams: SupportChatUtmParams = { utm_app: getSuiteVersion() };

        if (!isPortfolioTrackerDevice) {
            if (deviceModel) {
                deviceUtmParams.utm_model = deviceModel;
            }
            if (firmwareVersion) {
                deviceUtmParams.utm_fw = firmwareVersion;
            }
            if (firmwareRevision) {
                deviceUtmParams.utm_rev = firmwareRevision;
            }
            deviceUtmParams.utm_passphrase = isDeviceProtectedByPassphrase ? 'true' : 'false';
        }

        return withUtmParams(supportChatUrl, deviceUtmParams);
    },
);
