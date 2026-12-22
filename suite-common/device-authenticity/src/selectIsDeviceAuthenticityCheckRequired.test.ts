import type { PersistentDeviceDataRootState } from '@suite-common/persistent-device-data';
import type { PersistentDeviceData, TrezorDevice } from '@suite-common/suite-types';
import {
    defaultDevicePersistentData,
    mockStoredAuthenticateDeviceResult,
    mockSuiteDevice,
} from '@suite-common/suite-types/mocks';
import { DeviceModelInternal } from '@trezor/device-utils';

import { selectIsDeviceAuthenticityCheckRequired } from './selectIsDeviceAuthenticityCheckRequired';

const DEVICE_ID = 'device-id';

type MockConnectedDeviceParams = {
    internalModel?: DeviceModelInternal;
    isBootloaderLocked?: boolean;
};

const mockConnectedDevice = ({
    internalModel = DeviceModelInternal.T3T1,
    isBootloaderLocked = true,
}: MockConnectedDeviceParams = {}): TrezorDevice =>
    mockSuiteDevice(
        { id: DEVICE_ID, connected: true, available: true },
        { internal_model: internalModel, bootloader_locked: isBootloaderLocked },
    );

const mockState = (
    persistentDeviceData?: Partial<PersistentDeviceData>,
): PersistentDeviceDataRootState => ({
    persistentDeviceData: {
        devices: persistentDeviceData
            ? [{ ...defaultDevicePersistentData, device_id: DEVICE_ID, ...persistentDeviceData }]
            : [],
    },
});

describe(selectIsDeviceAuthenticityCheckRequired.name, () => {
    it('returns true for a supported device without a persisted result', () => {
        expect(
            selectIsDeviceAuthenticityCheckRequired(mockState(), mockConnectedDevice(), true),
        ).toBe(true);
    });

    it('returns false when a successful result is persisted', () => {
        const state = mockState({ authenticityResult: mockStoredAuthenticateDeviceResult() });

        expect(selectIsDeviceAuthenticityCheckRequired(state, mockConnectedDevice(), true)).toBe(
            false,
        );
    });

    it('returns true when a failed result is persisted, so the check is retried', () => {
        const state = mockState({ authenticityResult: { valid: false, error: 'error' } });

        expect(selectIsDeviceAuthenticityCheckRequired(state, mockConnectedDevice(), true)).toBe(
            true,
        );
    });

    it('returns false when the check is disabled', () => {
        expect(
            selectIsDeviceAuthenticityCheckRequired(mockState(), mockConnectedDevice(), false),
        ).toBe(false);
    });

    it('returns false for a device not supporting the check', () => {
        const device = mockConnectedDevice({ internalModel: DeviceModelInternal.T2T1 });

        expect(selectIsDeviceAuthenticityCheckRequired(mockState(), device, true)).toBe(false);
    });

    it('returns true for a device with an unlocked bootloader, so the check runs and fails', () => {
        const device = mockConnectedDevice({ isBootloaderLocked: false });

        expect(selectIsDeviceAuthenticityCheckRequired(mockState(), device, true)).toBe(true);
    });
});
