import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDeviceStaticSessionId,
    selectIsDeviceAuthorized,
    selectIsDeviceBackedUp,
    selectIsDeviceConnected,
    selectIsDeviceInitialized,
    selectIsDeviceUnlocked,
    selectIsFirmwareUpgradable,
    selectIsPortfolioTrackerDevice,
    selectIsReconnectRequested,
    selectShouldOfferUpdateFirmware,
} from '@suite-common/device';
import { selectIsAnyDeviceCheckRequired } from '@suite-common/device-authenticity';
import { type MessageSystemRootState } from '@suite-common/message-system';
import {
    type WithSuiteSyncState,
    selectHasDeviceSuiteSyncError,
    selectSuiteSyncInteraction,
} from '@suite-common/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type AccountsRootState,
    type DiscoveryRootState,
    selectHasOnlyEmptyPortfolioTracker,
    selectHasRunningDiscovery,
    selectIsAnyNetworkEnabled,
    selectIsDiscoveredDeviceAccountless,
} from '@suite-common/wallet-core';
import {
    type NativeDeviceRootState,
    selectIsDeviceFirmwareUpdateRequiredAndAvailable,
    selectIsDeviceSetupSupported,
} from '@suite-native/device';
import { selectIsFirmwareUpdateFeatureEnabled } from '@suite-native/firmware';
import { selectDeviceAuthenticityCheckSettings } from '@suite-native/settings';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { type HomeScreenState } from './homescreenTypes';

export type HomeScreenRootState = NativeDeviceRootState & WithSuiteSyncState;

const createMemoizedSelector = createWeakMapSelector.withTypes<
    DeviceRootState &
        AccountsRootState &
        DiscoveryRootState &
        WithSuiteSyncState &
        MessageSystemRootState
>();

export const selectShouldDisplayUpgradeFirmwareAlert = createMemoizedSelector(
    [
        selectIsFirmwareUpgradable,
        selectShouldOfferUpdateFirmware,
        selectIsPortfolioTrackerDevice,
        selectHasRunningDiscovery,
        selectIsDeviceConnected,
        selectIsDeviceBackedUp,
        selectIsFirmwareUpdateFeatureEnabled,
    ],
    (
        isFirmwareUpgradable,
        shouldOfferUpdateFirmware,
        isPortfolioTracker,
        isDiscoveryRunning,
        isDeviceConnected,
        isDeviceBackedUp,
        isFirmwareUpdateFeatureEnabled,
    ) =>
        isFirmwareUpgradable &&
        shouldOfferUpdateFirmware &&
        !isPortfolioTracker &&
        !isDiscoveryRunning &&
        isDeviceConnected &&
        isDeviceBackedUp &&
        isFirmwareUpdateFeatureEnabled,
);

export const selectShouldDisplaySuiteSyncAlert = createMemoizedSelector(
    [
        (state: WithSuiteSyncState & DeviceRootState, deviceKey: DeviceKey | undefined) =>
            selectHasDeviceSuiteSyncError(state, selectDeviceStaticSessionId(state, deviceKey)),
        selectIsDeviceConnected,
        (
            state: WithSuiteSyncState & DeviceRootState & MessageSystemRootState,
            deviceKey: DeviceKey | undefined,
        ) => selectSuiteSyncInteraction(state, selectDeviceStaticSessionId(state, deviceKey)),
    ],
    (hasSuiteSyncError, isDeviceConnected, interactionNeeded) =>
        interactionNeeded === 'keys-needed' && (hasSuiteSyncError || !isDeviceConnected),
);

export const selectShouldDisplaySuiteSyncFirmwareUpdateAlert = createMemoizedSelector(
    [
        (
            state: WithSuiteSyncState & DeviceRootState & MessageSystemRootState,
            deviceKey: DeviceKey | undefined,
        ) => selectSuiteSyncInteraction(state, selectDeviceStaticSessionId(state, deviceKey)),
    ],
    interactionNeeded => interactionNeeded === 'firmware-upgrade-needed',
);

export const selectAreTransferButtonsEnabled = (
    state: DeviceRootState & DiscoveryRootState,
    deviceKey: DeviceKey | undefined,
): boolean =>
    selectIsDeviceAuthorized(state, deviceKey) && !selectHasRunningDiscovery(state, deviceKey);

export const selectIsAssetListLoading = (
    state: DeviceRootState & DiscoveryRootState,
    deviceKey: DeviceKey | undefined,
): boolean =>
    selectHasRunningDiscovery(state, deviceKey) || !selectIsDeviceAuthorized(state, deviceKey);

export const selectHomeScreenState = (
    state: NativeDeviceRootState,
    deviceKey: DeviceKey | undefined,
): HomeScreenState => {
    const isDeviceConnected = selectIsDeviceConnected(state, deviceKey);
    const isDeviceUnlocked = selectIsDeviceUnlocked(state, deviceKey);
    const isDeviceAuthorized = selectIsDeviceAuthorized(state, deviceKey);
    const isDeviceSetupSupported = selectIsDeviceSetupSupported(state, deviceKey);
    const isDeviceInitialized = selectIsDeviceInitialized(state, deviceKey);
    const isReconnectRequested = selectIsReconnectRequested(state, deviceKey);
    const isAnyNetworkEnabled = selectIsAnyNetworkEnabled(state);
    const isPortfolioTrackerDevice = selectIsPortfolioTrackerDevice(state, deviceKey);
    const hasOnlyEmptyPortfolioTracker = selectHasOnlyEmptyPortfolioTracker(state, deviceKey);
    const isDiscoveredDeviceAccountless = selectIsDiscoveredDeviceAccountless(state, deviceKey);
    const hasRunningDiscovery = selectHasRunningDiscovery(state, deviceKey);
    const isAnyDeviceCheckRequired = selectIsAnyDeviceCheckRequired(
        state,
        selectDeviceByKey(state, deviceKey),
        selectDeviceAuthenticityCheckSettings(state),
    );
    const isDeviceFirmwareUpdateRequiredAndAvailable =
        selectIsDeviceFirmwareUpdateRequiredAndAvailable(state, deviceKey);

    // Checked before crossroads: Connect refuses device calls on FW it marks as required, so the device may stay locked.
    if (isDeviceFirmwareUpdateRequiredAndAvailable && !isReconnectRequested) {
        return 'firmwareUpdateRequired';
    }

    // Crossroads is displayed either when there is no real device connected and the portfolio tracker
    // has no accounts, or when a device is connected but PIN entry or THP confirmation was canceled.
    if (hasOnlyEmptyPortfolioTracker || (!isDeviceUnlocked && !isDeviceAuthorized)) {
        return 'emptyPortfolioCrossroads';
    }

    if (isPortfolioTrackerDevice && isDiscoveredDeviceAccountless) {
        return 'emptyPortfolioTracker';
    }

    if (isDeviceConnected) {
        // The isReconnectRequested flag is set only after the device is wiped. It indicates that old data
        // is still in Redux but the physical device is already in initialize state and ready for setup.
        if (isDeviceSetupSupported && (!isDeviceInitialized || isReconnectRequested)) {
            return 'uninitializedDevice';
        }

        // Lets user re-enter the checks, if they cancelled them before.
        if (isDeviceInitialized && isAnyDeviceCheckRequired) {
            return 'deviceChecksRequired';
        }

        if (isDeviceInitialized && !isAnyNetworkEnabled) {
            return 'noNetworkConfigured';
        }
    }

    if (isDiscoveredDeviceAccountless && !hasRunningDiscovery) {
        return 'discoveryNotFinished';
    }

    return 'portfolioContent';
};
