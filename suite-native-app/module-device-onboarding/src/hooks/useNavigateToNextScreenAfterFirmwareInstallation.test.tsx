import type { TrezorDevice } from '@suite-common/suite-types';
import { defaultDevicePersistentData, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { DeviceOnboardingStackRoutes } from '@suite-native/navigation';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { DeviceModelInternal } from '@trezor/device-utils';

import { useNavigateToNextScreenAfterFirmwareInstallation } from './useNavigateToNextScreenAfterFirmwareInstallation';

const mockReplace = jest.fn();

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ replace: mockReplace }),
}));

const DEVICE_ID = 'device-id';

const mockUninitializedDevice = (
    internalModel: DeviceModelInternal,
    unavailableCapabilities: TrezorDevice['unavailableCapabilities'] = {},
) =>
    mockSuiteDevice(
        { id: DEVICE_ID, connected: true, available: true, unavailableCapabilities },
        { internal_model: internalModel, initialized: false },
    );

const renderUseNavigateToNextScreenAfterFirmwareInstallation = (
    device: TrezorDevice,
    isDeviceAuthenticityCheckEnabled = true,
) =>
    renderHookWithStoreProvider(() => useNavigateToNextScreenAfterFirmwareInstallation(), {
        preloadedState: {
            appSettings: { isDeviceAuthenticityCheckEnabled },
            device: { selectedDevice: device, devices: [device] },
            persistentDeviceData: {
                devices: [
                    {
                        ...defaultDevicePersistentData,
                        device_id: DEVICE_ID,
                        internal_model: device.features?.internal_model,
                    },
                ],
            },
            thp: { step: null },
        },
    });

describe(useNavigateToNextScreenAfterFirmwareInstallation.name, () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('continues to the authenticity check even if the device reports the tutorial as unavailable', async () => {
        const { result } = await renderUseNavigateToNextScreenAfterFirmwareInstallation(
            mockUninitializedDevice(DeviceModelInternal.T3T1, { tutorial: 'update-required' }),
        );

        await act(() => result.current.navigateToNextScreenAfterFirmwareInstallation());

        expect(mockReplace).toHaveBeenCalledWith(DeviceOnboardingStackRoutes.DeviceAuthenticity);
    });

    it('continues to the tutorial if the authenticity check is disabled', async () => {
        const { result } = await renderUseNavigateToNextScreenAfterFirmwareInstallation(
            mockUninitializedDevice(DeviceModelInternal.T3T1),
            false,
        );

        await act(() => result.current.navigateToNextScreenAfterFirmwareInstallation());

        expect(mockReplace).toHaveBeenCalledWith(DeviceOnboardingStackRoutes.DeviceTutorial);
    });

    it('continues to the wallet creation for a device without the authenticity check and tutorial', async () => {
        const { result } = await renderUseNavigateToNextScreenAfterFirmwareInstallation(
            mockUninitializedDevice(DeviceModelInternal.T2T1, { tutorial: 'no-support' }),
        );

        await act(() => result.current.navigateToNextScreenAfterFirmwareInstallation());

        expect(mockReplace).toHaveBeenCalledWith(
            DeviceOnboardingStackRoutes.CreateOrRecoverCrossroads,
        );
    });
});
