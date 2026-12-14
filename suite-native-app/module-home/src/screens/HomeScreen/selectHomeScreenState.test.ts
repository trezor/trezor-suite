import {
    PORTFOLIO_TRACKER_DEVICE_ID,
    PORTFOLIO_TRACKER_DEVICE_STATE,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    type NativeDeviceRootState,
    minimalFirmwareVersionSupportedByApp,
} from '@suite-native/device';
import { createStoreFromPreloadedState } from '@suite-native/test-utils-store';
import { DeviceModelInternal } from '@trezor/device-utils';

import { selectHomeScreenState } from './homescreenSelectors';

const TEST_SESSION_ID = 'address@hash:0' as const;
const TEST_DEVICE_KEY = 'device_key';

const defaultPreloadedState: Record<string, unknown> = {
    appSettings: { isDeviceAuthenticityCheckEnabled: true },
    persistentDeviceData: { devices: [] },
};

const buildState = (preloadedState: Record<string, unknown>): NativeDeviceRootState =>
    createStoreFromPreloadedState({
        ...defaultPreloadedState,
        ...preloadedState,
    } as NativeDeviceRootState).getState();

describe('selectHomeScreenState', () => {
    describe('portfolioContent', () => {
        it('should return portfolioContent when device is connected, authorized and has accounts', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: true,
                        state: { staticSessionId: TEST_SESSION_ID },
                        features: { initialized: true },
                    },
                    devices: [{ id: 'device_id' }],
                },
                wallet: {
                    settings: { enabledNetworks: ['btc'] },
                    accounts: [{ deviceState: TEST_SESSION_ID, visible: true }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'portfolioContent',
            );
        });

        it('should return portfolioContent when device is disconnected, authorized and has accounts', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: false,
                        state: { staticSessionId: TEST_SESSION_ID },
                        features: { initialized: true },
                    },
                    devices: [{ id: 'device_id' }],
                },
                wallet: {
                    settings: { enabledNetworks: ['btc'] },
                    accounts: [{ deviceState: TEST_SESSION_ID, visible: true }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'portfolioContent',
            );
        });

        it('should return portfolioContent when portfolio tracker with accounts is selected', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        id: PORTFOLIO_TRACKER_DEVICE_ID,
                        state: { staticSessionId: PORTFOLIO_TRACKER_DEVICE_STATE },
                        features: { unlocked: true },
                    },
                    devices: [{ id: PORTFOLIO_TRACKER_DEVICE_ID, key: TEST_DEVICE_KEY }],
                },
                wallet: {
                    accounts: [{ deviceState: PORTFOLIO_TRACKER_DEVICE_STATE, visible: true }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'portfolioContent',
            );
        });
    });

    describe('uninitializedDevice', () => {
        it('should return uninitializedDevice when device is connected in bootloader and not initialized', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: true,
                        mode: 'bootloader',
                        features: {
                            initialized: false,
                            unlocked: true,
                            internal_model: DeviceModelInternal.T3B1,
                        },
                    },
                    devices: [{ id: 'device_id' }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'uninitializedDevice',
            );
        });

        it('should return uninitializedDevice when device is connected, authorized, unlocked and not initialized', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: true,
                        state: {},
                        features: {
                            initialized: false,
                            unlocked: true,
                            internal_model: DeviceModelInternal.T3B1,
                        },
                    },
                    devices: [{ id: 'device_id' }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'uninitializedDevice',
            );
        });

        it('should return uninitializedDevice when reconnect is requested after wipe device flow', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: true,
                        reconnectRequested: true,
                        features: {
                            initialized: true,
                            unlocked: true,
                            internal_model: DeviceModelInternal.T3B1,
                        },
                        state: {},
                    },
                    devices: [{ id: 'device_id' }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'uninitializedDevice',
            );
        });
    });

    describe('firmwareRequired', () => {
        it('should return firmwareRequired when connected initialized device is locked and has FW required by Connect', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: true,
                        firmware: 'required',
                        features: {
                            initialized: true,
                            unlocked: false,
                            internal_model: DeviceModelInternal.T3T1,
                        },
                    },
                    devices: [{ id: 'device_id' }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'firmwareUpdateRequired',
            );
        });

        // No special handling is needed or desired for this case, because onboarding has its own FW update flow and it cannot be skipped, so this case is handled like normal onboarding.
        it('should return uninitializedDevice when uninitialized device has FW required by Connect', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: true,
                        firmware: 'required',
                        state: {},
                        features: {
                            initialized: false,
                            unlocked: true,
                            internal_model: DeviceModelInternal.T3T1,
                        },
                    },
                    devices: [{ id: 'device_id' }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'uninitializedDevice',
            );
        });

        it('should not return firmwareRequired when device with FW required by Connect is disconnected', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: false,
                        firmware: 'required',
                        state: { staticSessionId: TEST_SESSION_ID },
                        features: { initialized: true, internal_model: DeviceModelInternal.T3T1 },
                    },
                    devices: [{ id: 'device_id' }],
                },
                wallet: {
                    settings: { enabledNetworks: ['btc'] },
                    accounts: [{ deviceState: TEST_SESSION_ID, visible: true }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'portfolioContent',
            );
        });
    });

    describe('emptyPortfolioCrossroads', () => {
        it('should return emptyPortfolioCrossroads when device is connected, not initialized, but model does not support setup', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: true,
                        state: undefined,
                        features: { initialized: false, internal_model: DeviceModelInternal.T1B1 },
                    },
                    devices: [{ id: 'device_id' }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'emptyPortfolioCrossroads',
            );
        });

        it('should return emptyPortfolioCrossroads when device is connected, not initialized and not authorized', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: true,
                        features: { initialized: false, internal_model: DeviceModelInternal.T3B1 },
                    },
                    devices: [{ id: 'device_id' }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'emptyPortfolioCrossroads',
            );
        });

        it('should return emptyPortfolioCrossroads when device is connected, not initialized and thp-locked', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: true,
                        status: 'thp-locked',
                        features: { initialized: false, internal_model: DeviceModelInternal.T3B1 },
                    },
                    devices: [{ id: 'device_id' }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'emptyPortfolioCrossroads',
            );
        });

        it('should return emptyPortfolioCrossroads when only portfolio tracker is present', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: false,
                        features: { initialized: true },
                        state: {},
                    },
                    devices: [{ id: PORTFOLIO_TRACKER_DEVICE_ID }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'emptyPortfolioCrossroads',
            );
        });

        it('should return emptyPortfolioCrossroads when device is not authorized', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: false,
                        features: { initialized: true },
                        state: undefined,
                    },
                    devices: [{ id: 'device_id' }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'emptyPortfolioCrossroads',
            );
        });
    });

    describe('deviceChecksRequired', () => {
        const buildInitializedDeviceState = (
            internalModel: DeviceModelInternal,
            persistentDeviceData: Record<string, unknown>[] = [],
        ) => {
            const [major_version, minor_version, patch_version] =
                minimalFirmwareVersionSupportedByApp[internalModel];

            return buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        id: 'device_id',
                        connected: true,
                        features: {
                            initialized: true,
                            internal_model: internalModel,
                            major_version,
                            minor_version,
                            patch_version,
                        },
                        state: {},
                    },
                    devices: [{ id: 'device_id', key: TEST_DEVICE_KEY }],
                },
                persistentDeviceData: { devices: persistentDeviceData },
            });
        };

        it('should return deviceChecksRequired when initialized device has not passed the manual check', () => {
            const state = buildInitializedDeviceState(DeviceModelInternal.T2T1);

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'deviceChecksRequired',
            );
        });

        it('should return deviceChecksRequired for initialized T1B1', () => {
            const state = buildInitializedDeviceState(DeviceModelInternal.T1B1);

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'deviceChecksRequired',
            );
        });

        it('should not return deviceChecksRequired when the manual check has been passed', () => {
            const state = buildInitializedDeviceState(DeviceModelInternal.T2T1, [
                { device_id: 'device_id', manualCheckResult: { success: true } },
            ]);

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'noNetworkConfigured',
            );
        });
    });

    describe('noNetworkConfigured', () => {
        it('should return noNetworkConfigured when device is connected, initialized, authorized, but no network is configured', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        connected: true,
                        features: { initialized: true },
                        state: {},
                    },
                    devices: [{ id: 'device_id' }],
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'noNetworkConfigured',
            );
        });
    });

    describe('discoveryNotFinished', () => {
        it('should return discoveryNotFinished when device is accountless and discovery failed', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        path: '03d8e657',
                        features: { initialized: true, unlocked: true },
                        state: {},
                    },
                    devices: [{ id: 'device_id' }],
                },
                wallet: {
                    settings: { enabledNetworks: ['btc'] },
                    discovery: { '03d8e657': { status: 'failed' } },
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'discoveryNotFinished',
            );
        });
    });

    describe('emptyPortfolioTracker', () => {
        it('should return emptyPortfolioTracker when portfolio tracker is selected alongside a real device', () => {
            const state = buildState({
                device: {
                    selectedDevice: {
                        key: TEST_DEVICE_KEY,
                        id: PORTFOLIO_TRACKER_DEVICE_ID,
                        features: { initialized: true },
                        state: {},
                    },
                    devices: [
                        { id: 'real_device_id' },
                        { id: PORTFOLIO_TRACKER_DEVICE_ID, key: TEST_DEVICE_KEY },
                    ],
                },
                wallet: {
                    settings: { enabledNetworks: ['btc'] },
                },
            });

            expect(selectHomeScreenState(state, selectSelectedDeviceKey(state))).toBe(
                'emptyPortfolioTracker',
            );
        });
    });
});
