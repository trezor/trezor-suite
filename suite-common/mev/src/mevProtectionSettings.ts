import {
    type DeviceRootState,
    selectHasBitcoinOnlyFirmware,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureEnabled,
} from '@suite-common/message-system';
import { createWeakMapSelector } from '@trezor/redux-utils';

const createMemoizedSelector = createWeakMapSelector.withTypes<
    DeviceRootState & MessageSystemRootState
>();

export type MevProtectionRootState = MessageSystemRootState;

export const selectIsMevProtectionFeatureEnabled = (state: MevProtectionRootState) =>
    selectIsFeatureEnabled(state, Feature.mevProtection, true);

export const selectIsMevProtectionSettingsVisible = createMemoizedSelector(
    [
        selectIsMevProtectionFeatureEnabled,
        (state: DeviceRootState) =>
            selectHasBitcoinOnlyFirmware(state, selectSelectedDeviceKey(state)),
    ],
    (isFeatureEnabled, hasBitcoinOnlyFirmware) => isFeatureEnabled && !hasBitcoinOnlyFirmware,
);
