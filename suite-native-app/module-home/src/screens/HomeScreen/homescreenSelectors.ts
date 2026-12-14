import {
    type DeviceRootState,
    selectDeviceStaticSessionId,
    selectIsDeviceAuthorized,
    selectIsDeviceBackedUp,
    selectIsDeviceConnected,
    selectIsDeviceInitialized,
    selectIsDeviceUnlocked,
    selectIsFirmwareUpgradable,
    selectIsPortfolioTrackerDevice,
    selectIsReconnectRequested,
    selectSelectedDevice,
    selectSelectedDeviceKey,
    selectShouldOfferUpdateFirmware,
} from '@suite-common/device';
import { selectIsAnyDeviceCheckRequired } from '@suite-common/device-authenticity';
import { type MessageSystemRootState } from '@suite-common/message-system';
import {
    type WithSuiteSyncState,
    selectHasDeviceSuiteSyncError,
    selectSuiteSyncInteraction,
} from '@suite-common/suite-sync';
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

const createMemoizedSelector = createWeakMapSelector.withTypes<
    DeviceRootState &
        AccountsRootState &
        DiscoveryRootState &
        WithSuiteSyncState &
        MessageSystemRootState
>();

export const selectShouldDisplayUpgradeFirmwareAlert = createMemoizedSelector(
    [
        // TODO(device-key): Take a `deviceKey` parameter for these reads instead of the selection,
        // so the caller names the device the alert is shown for.
        (state: DeviceRootState) =>
            selectIsFirmwareUpgradable(state, selectSelectedDeviceKey(state)),
        (state: DeviceRootState) =>
            selectShouldOfferUpdateFirmware(state, selectSelectedDeviceKey(state)),
        (state: DeviceRootState) =>
            selectIsPortfolioTrackerDevice(state, selectSelectedDeviceKey(state)),
        selectHasRunningDiscovery,
        (state: DeviceRootState) => selectIsDeviceConnected(state, selectSelectedDeviceKey(state)),
        (state: DeviceRootState) => selectIsDeviceBackedUp(state, selectSelectedDeviceKey(state)),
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
        // TODO(device-key): Take a `deviceKey` parameter for these reads instead of the selection,
        // so the caller names the device the alert is shown for.
        (state: WithSuiteSyncState & DeviceRootState) =>
            selectHasDeviceSuiteSyncError(
                state,
                selectDeviceStaticSessionId(state, selectSelectedDeviceKey(state)),
            ),
        (state: DeviceRootState) => selectIsDeviceConnected(state, selectSelectedDeviceKey(state)),
        (state: WithSuiteSyncState & DeviceRootState & MessageSystemRootState) =>
            selectSuiteSyncInteraction(
                state,
                selectDeviceStaticSessionId(state, selectSelectedDeviceKey(state)),
            ),
    ],
    (hasSuiteSyncError, isDeviceConnected, interactionNeeded) =>
        interactionNeeded === 'keys-needed' && (hasSuiteSyncError || !isDeviceConnected),
);

export const selectShouldDisplaySuiteSyncFirmwareUpdateAlert = createMemoizedSelector(
    [
        // TODO(device-key): Take a `deviceKey` parameter for this read instead of the selection,
        // so the caller names the device the alert is shown for.
        (state: WithSuiteSyncState & DeviceRootState & MessageSystemRootState) =>
            selectSuiteSyncInteraction(
                state,
                selectDeviceStaticSessionId(state, selectSelectedDeviceKey(state)),
            ),
    ],
    interactionNeeded => interactionNeeded === 'firmware-upgrade-needed',
);

export const selectAreTransferButtonsEnabled = (
    state: DeviceRootState & DiscoveryRootState,
): boolean =>
    // TODO(device-key): Take a `deviceKey` parameter instead of reading the selection, so the
    // caller names the device whose transfer buttons it enables.
    selectIsDeviceAuthorized(state, selectSelectedDeviceKey(state)) &&
    !selectHasRunningDiscovery(state);

export const selectIsAssetListLoading = (state: DeviceRootState & DiscoveryRootState): boolean =>
    selectHasRunningDiscovery(state) ||
    // TODO(device-key): Take a `deviceKey` parameter instead of reading the selection, so the
    // caller names the device whose assets are listed.
    !selectIsDeviceAuthorized(state, selectSelectedDeviceKey(state));

export const selectHomeScreenState = (state: NativeDeviceRootState): HomeScreenState => {
    // TODO(device-key): Take a `deviceKey` parameter instead of reading the selection (also for
    // `selectSelectedDevice` below), so the caller names the device the home screen shows.
    const selectedDeviceKey = selectSelectedDeviceKey(state);
    const isDeviceConnected = selectIsDeviceConnected(state, selectedDeviceKey);
    const isDeviceUnlocked = selectIsDeviceUnlocked(state, selectedDeviceKey);
    const isDeviceAuthorized = selectIsDeviceAuthorized(state, selectedDeviceKey);
    const isDeviceSetupSupported = selectIsDeviceSetupSupported(state);
    const isDeviceInitialized = selectIsDeviceInitialized(state, selectedDeviceKey);
    const isReconnectRequested = selectIsReconnectRequested(state, selectedDeviceKey);
    const isAnyNetworkEnabled = selectIsAnyNetworkEnabled(state);
    const isPortfolioTrackerDevice = selectIsPortfolioTrackerDevice(state, selectedDeviceKey);
    const hasOnlyEmptyPortfolioTracker = selectHasOnlyEmptyPortfolioTracker(state);
    const isDiscoveredDeviceAccountless = selectIsDiscoveredDeviceAccountless(state);
    const hasRunningDiscovery = selectHasRunningDiscovery(state);
    const isAnyDeviceCheckRequired = selectIsAnyDeviceCheckRequired(
        state,
        selectSelectedDevice(state),
        selectDeviceAuthenticityCheckSettings(state),
    );
    const isDeviceFirmwareUpdateRequiredAndAvailable =
        selectIsDeviceFirmwareUpdateRequiredAndAvailable(state);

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
