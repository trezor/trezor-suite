import { A } from '@mobily/ts-belt';

import {
    type DeviceRootState,
    getIsDeviceIdValid,
    selectDeviceFirmwareVersionArray,
    selectDeviceInstances,
    selectDeviceModel,
    selectHasDeviceFirmwareInstalled,
    selectIsConnectedDeviceUninitialized,
    selectIsDeviceConnected,
    selectIsDeviceConnectedAndAuthorized,
    selectIsDeviceInBootloader,
    selectIsDeviceInitialized,
    selectIsDeviceThpLocked,
    selectIsDiscoveryEntropyCheckDismissed,
    selectIsFirmwareAuthenticityCheckDismissed,
    selectIsFirmwareUpdateRequired,
    selectIsPortfolioTrackerDevice,
    selectIsUnacquiredDevice,
    selectSelectedDevice,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    type StakingRootState,
    selectStakingAmountsOutsideBalance,
} from '@suite-common/earn-staking';
import {
    getFirmwareAuthenticityCheckErrors,
    getIsHardRevisionCheckError,
    getIsRetriableRevisionCheckError,
} from '@suite-common/firmware-authenticity';
import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureEnabled,
} from '@suite-common/message-system';
import {
    type PersistentDeviceDataRootState,
    selectDeviceAuthenticityByDeviceId,
    selectIsDeviceInvariabilityCheckSuccess,
    selectIsDiscoveryEntropyCheckFailed,
    selectIsEntropyCheckFailed,
} from '@suite-common/persistent-device-data';
import { type ThpRootState, selectThpAutoconnectStep } from '@suite-common/thp';
import {
    type AccountsRootState,
    type DiscoveryRootState,
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectAccountsByDeviceState,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectDeviceAccounts,
    selectHasRunningDiscovery,
    selectIsDiscoveredDeviceAccountless,
} from '@suite-common/wallet-core';
import { areBaseCurrencyAmountsEqual, asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { getTotalFiatBalance } from '@suite-common/wallet-utils';
import { type DeviceOnboardingSliceRootState } from '@suite-native/device-onboarding';
import { type FeatureFlagsRootState } from '@suite-native/feature-flags';
import { type NativeFirmwareRootState } from '@suite-native/firmware';
import {
    type SettingsSliceRootState,
    selectAreDeviceMetaChecksEnabled,
    selectIsDeviceAuthenticityCheckEnabled,
    selectIsFirmwareRevisionCheckEnabled,
} from '@suite-native/settings';
import { type Device } from '@trezor/connect';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { isNotNullOrUndefined } from '@trezor/utils';

import { getIsDeviceSetupSupported, getIsFirmwareVersionSupportedByApp } from './utils';

export type NativeDeviceRootState = DeviceRootState &
    PersistentDeviceDataRootState &
    ThpRootState &
    AccountsRootState &
    DiscoveryRootState &
    SettingsSliceRootState &
    WalletSettingsRootState &
    FiatRatesRootState &
    FeatureFlagsRootState &
    NativeFirmwareRootState &
    MessageSystemRootState &
    DeviceOnboardingSliceRootState &
    StakingRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<NativeDeviceRootState>();

export const selectIsFirmwareUpdateRequiredInApp = (state: DeviceRootState) => {
    // TODO(device-key): Take a `deviceKey` parameter, so callers working with a device other than
    // the selected one (an account's or a flow's) get that device's result.
    const selectedDeviceKey = selectSelectedDeviceKey(state);
    const deviceFwVersion = selectDeviceFirmwareVersionArray(state, selectedDeviceKey);
    const deviceModel = selectDeviceModel(state, selectedDeviceKey);
    const isFirmwareUpdateRequiredByConnect = selectIsFirmwareUpdateRequired(
        state,
        selectedDeviceKey,
    );
    const isFirmwareVersionSupportedByApp = getIsFirmwareVersionSupportedByApp(
        deviceFwVersion,
        deviceModel,
    );
    const isFirmwareUpdateRequiredByApp = !isFirmwareVersionSupportedByApp;

    return isFirmwareUpdateRequiredByConnect || isFirmwareUpdateRequiredByApp;
};

export const selectIsDeviceReadyToUse = (
    state: DeviceRootState & AccountsRootState & DiscoveryRootState,
) => {
    // TODO(device-key): Take a `deviceKey` parameter, also for selectIsFirmwareUpdateRequiredInApp
    // below, so callers can check a device other than the selected one.
    const selectedDeviceKey = selectSelectedDeviceKey(state);
    const isUnacquiredDevice = selectIsUnacquiredDevice(state, selectedDeviceKey);
    const isFirmwareUpdateRequired = selectIsFirmwareUpdateRequiredInApp(state);
    const isDeviceUninitialized = selectIsConnectedDeviceUninitialized(state, selectedDeviceKey);

    return !isUnacquiredDevice && !isDeviceUninitialized && !isFirmwareUpdateRequired;
};

export const selectIsDeviceReadyToUseAndAuthorized = (
    state: DeviceRootState & AccountsRootState & DiscoveryRootState,
) => {
    const isDeviceReadyToUse = selectIsDeviceReadyToUse(state);
    // TODO(device-key): Take a `deviceKey` parameter and use it here and in
    // selectIsDeviceReadyToUse above, so callers can check a device other than the selected one.
    const isDeviceConnectedAndAuthorized = selectIsDeviceConnectedAndAuthorized(
        state,
        selectSelectedDeviceKey(state),
    );
    const isDiscoveredDeviceAccountless = selectIsDiscoveredDeviceAccountless(state);

    return isDeviceReadyToUse && isDeviceConnectedAndAuthorized && !isDiscoveredDeviceAccountless;
};

export const selectIsAppConnectionAvailable = (
    state: DeviceRootState & AccountsRootState & DiscoveryRootState,
) =>
    // TODO(device-key): Take a `deviceKey` parameter for both checks, so callers can check a
    // device other than the selected one.
    !selectIsPortfolioTrackerDevice(state, selectSelectedDeviceKey(state)) &&
    selectIsDeviceReadyToUseAndAuthorized(state);

export const selectIsDeviceConnectedAndThpUnlocked = createMemoizedSelector(
    [
        // TODO(device-key): Take a `deviceKey` parameter for this and the THP-lock input, so
        // useDeviceConnectionGuard can check the device its flow targets, not the selected one.
        (state: DeviceRootState) => selectIsDeviceConnected(state, selectSelectedDeviceKey(state)),
        (state: DeviceRootState) => selectIsDeviceThpLocked(state, selectSelectedDeviceKey(state)),
        selectThpAutoconnectStep,
    ],
    (isDeviceConnected, isDeviceThpLocked, thpAutoconnectStep) =>
        isDeviceConnected && !isDeviceThpLocked && thpAutoconnectStep === null,
);

export const selectDeviceError = (
    state: DeviceRootState & AccountsRootState & DiscoveryRootState,
) => {
    const device = selectSelectedDevice(state);

    return device?.error;
};

export const selectSelectedDeviceTotalFiatBalance = createMemoizedSelector(
    [
        selectDeviceAccounts,
        selectCurrentFiatRates,
        selectBaseCurrency,
        selectStakingAmountsOutsideBalance,
        selectHasRunningDiscovery,
    ],
    (deviceAccounts, rates, baseCurrencyCode, stakingBalances, hasRunningDiscovery) =>
        // Return no value until discovery finishes, so consumers don't rerender on every discovered account.
        hasRunningDiscovery
            ? undefined
            : asBaseCurrencyAmount(
                  getTotalFiatBalance({ deviceAccounts, baseCurrencyCode, rates, stakingBalances }),
              ),
    {
        memoizeOptions: {
            // Accounts and fiat rates churn on every sync; keep the previous BigNumber reference
            // when the amount is unchanged so useSelector consumers don't rerender.
            resultEqualityCheck: areBaseCurrencyAmountsEqual,
        },
    },
);

export const selectDeviceTotalFiatBalanceByDeviceState = createMemoizedSelector(
    [
        selectAccountsByDeviceState,
        selectCurrentFiatRates,
        selectBaseCurrency,
        selectStakingAmountsOutsideBalance,
    ],
    (deviceAccounts, rates, baseCurrencyCode, stakingBalances) =>
        asBaseCurrencyAmount(
            getTotalFiatBalance({ deviceAccounts, baseCurrencyCode, rates, stakingBalances }),
        ),
    {
        memoizeOptions: {
            // Accounts and fiat rates churn on every sync; keep the previous BigNumber reference
            // when the amount is unchanged so useSelector consumers don't rerender.
            resultEqualityCheck: areBaseCurrencyAmountsEqual,
        },
    },
);

export const selectHasNoDeviceWithEmptyPassphrase = createMemoizedSelector(
    // TODO(device-key): Take a `deviceKey` parameter, so callers can check a device other than
    // the selected one.
    [(state: DeviceRootState) => selectDeviceInstances(state, selectSelectedDeviceKey(state))],
    deviceInstances => A.isEmpty(deviceInstances.filter(d => d.useEmptyPassphrase)),
);

type FwAuthenticityCheckState = NativeDeviceRootState & MessageSystemRootState;
/**
 * Get firmware revision check error, or null if check was successful / skipped, if the check is enabled in settings and through message system.
 */
export const selectFirmwareRevisionCheckErrorIfEnabled = (
    state: FwAuthenticityCheckState,
    device: Device,
) => {
    const { revisionCheckError } = getFirmwareAuthenticityCheckErrors(device);
    const isFirmwareRevisionCheckEnabled = selectIsFirmwareRevisionCheckEnabled(state);
    const isMessageSystemFeatureEnabled = selectIsFeatureEnabled(
        state,
        Feature.firmwareRevisionCheckMobile,
        true,
    );
    const isCheckEnabled = isFirmwareRevisionCheckEnabled && isMessageSystemFeatureEnabled;

    return isCheckEnabled ? revisionCheckError : null;
};
export const selectSelectedDeviceFirmwareRevisionCheckErrorIfEnabled = (
    state: FwAuthenticityCheckState,
) => {
    const device = selectSelectedDevice(state);
    if (!device) return null;

    return selectFirmwareRevisionCheckErrorIfEnabled(state, device);
};
export const selectShouldRetryFirmwareRevisionCheckError = (
    state: FwAuthenticityCheckState,
): boolean =>
    getIsRetriableRevisionCheckError(
        selectSelectedDeviceFirmwareRevisionCheckErrorIfEnabled(state),
    );

/**
 * Determine if either of firmware authenticity checks is considered as hard failure (in order to restrict interaction with device).
 */
export const selectHasFirmwareAuthenticityCheckHardFailed = createMemoizedSelector(
    [selectFirmwareRevisionCheckErrorIfEnabled],
    revisionError => getIsHardRevisionCheckError(revisionError), // FW hash check to be implemented
);

export const selectHasFirmwareAuthenticityCheckHardFailedForSelectedDevice = (
    state: FwAuthenticityCheckState,
) => {
    const device = selectSelectedDevice(state);
    if (!device) return false;

    return selectHasFirmwareAuthenticityCheckHardFailed(state, device);
};

export const selectIsEntropyCheckEnabledAndFailed = createMemoizedSelector(
    [
        (state: FwAuthenticityCheckState) =>
            selectIsFeatureEnabled(state, Feature.entropyCheckMobile, true),
        selectIsEntropyCheckFailed,
    ],
    (isFeatureEnabled, isEntropyCheckFailed) => isFeatureEnabled && isEntropyCheckFailed,
);
export const selectIsEntropyCheckEnabledAndFailedForSelectedDevice = (
    state: FwAuthenticityCheckState,
) => {
    const device = selectSelectedDevice(state);
    if (!device) return false;

    return selectIsEntropyCheckEnabledAndFailed(state, device.id);
};

// Dismissal is not taken into account.
export const selectIsDiscoveryEntropyCheckEnabledAndFailed = createMemoizedSelector(
    [
        // Discovery check relies on the wallet creation check, so it's disabled by both flags.
        (state: MessageSystemRootState) =>
            selectIsFeatureEnabled(state, Feature.entropyCheckDiscovery, true) &&
            selectIsFeatureEnabled(state, Feature.entropyCheckMobile, true),
        selectIsDiscoveryEntropyCheckFailed,
    ],
    (isFeatureEnabled, isDiscoveryEntropyCheckFailed) =>
        isFeatureEnabled && isDiscoveryEntropyCheckFailed,
);

export const selectIsDeviceIdCheckEnabledAndFailed = createMemoizedSelector(
    [
        selectAreDeviceMetaChecksEnabled,
        (state: FwAuthenticityCheckState) => selectIsFeatureEnabled(state, Feature.idCheck, true),
        (_state: NativeDeviceRootState, device: Device) => device,
    ],
    (areDeviceMetaChecksEnabled, isFeatureEnabled, device) =>
        areDeviceMetaChecksEnabled && isFeatureEnabled && !getIsDeviceIdValid(device),
);

export const selectIsDeviceInvariabilityEnabledAndFailed = createMemoizedSelector(
    [
        selectAreDeviceMetaChecksEnabled,
        (state: FwAuthenticityCheckState) =>
            selectIsFeatureEnabled(state, Feature.invariabilityCheck, true),
        selectIsDeviceInvariabilityCheckSuccess,
    ],
    (areDeviceMetaChecksEnabled, isFeatureEnabled, isDeviceInvariabilityCheckSuccessful) =>
        areDeviceMetaChecksEnabled && isFeatureEnabled && !isDeviceInvariabilityCheckSuccessful,
);

export const selectIsDeviceAuthenticityCheckFailed = createMemoizedSelector(
    [selectDeviceAuthenticityByDeviceId],
    authenticityCheckResult => authenticityCheckResult?.valid === false,
);

export const selectIsDeviceSetupSupported = createMemoizedSelector(
    // TODO(device-key): Take a `deviceKey` parameter, so callers can check a device other than
    // the selected one.
    [(state: DeviceRootState) => selectDeviceModel(state, selectSelectedDeviceKey(state))],
    model => isNotNullOrUndefined(model) && getIsDeviceSetupSupported(model),
);

export const selectIsDeviceFirmwareUpdateRequiredAndAvailable = (state: NativeDeviceRootState) =>
    // TODO(device-key): Take a `deviceKey` parameter for all four checks, so callers can check a
    // device other than the selected one.
    selectIsDeviceConnected(state, selectSelectedDeviceKey(state)) &&
    selectIsDeviceSetupSupported(state) &&
    selectIsDeviceInitialized(state, selectSelectedDeviceKey(state)) &&
    selectIsFirmwareUpdateRequiredInApp(state);

export const selectShouldFactoryResetBeVisible = createMemoizedSelector(
    [
        // TODO(device-key): Take a `deviceKey` parameter for both inputs, so callers can check a
        // device other than the selected one.
        (state: DeviceRootState) =>
            selectIsDeviceInBootloader(state, selectSelectedDeviceKey(state)),
        (state: DeviceRootState) =>
            selectHasDeviceFirmwareInstalled(state, selectSelectedDeviceKey(state)),
    ],
    (isDeviceInBootloader, hasDeviceFirmwareInstalled) =>
        isDeviceInBootloader && hasDeviceFirmwareInstalled,
);

export const selectCompromisedDeviceFailedCheck = (
    state: NativeDeviceRootState,
    device: Device,
) => {
    const deviceId = device?.id;
    const isDeviceAuthenticityCheckEnabled = selectIsDeviceAuthenticityCheckEnabled(state);
    const isDeviceAuthenticityCheckFailed = selectIsDeviceAuthenticityCheckFailed(state, deviceId);
    const isEntropyCheckEnabledAndFailed = selectIsEntropyCheckEnabledAndFailed(state, deviceId);
    const isFirmwareAuthenticityCheckDismissed = selectIsFirmwareAuthenticityCheckDismissed(
        state,
        deviceId,
    );
    const hasFirmwareAuthenticityCheckHardFailed = selectHasFirmwareAuthenticityCheckHardFailed(
        state,
        device,
    );
    const isDeviceIdCheckEnabledAndFailed = selectIsDeviceIdCheckEnabledAndFailed(state, device);
    const isDeviceInvariabilityEnabledAndFailed = selectIsDeviceInvariabilityEnabledAndFailed(
        state,
        device,
    );
    const isDiscoveryEntropyCheckEnabledAndFailed = selectIsDiscoveryEntropyCheckEnabledAndFailed(
        state,
        deviceId,
    );
    const isDiscoveryEntropyCheckDismissed = selectIsDiscoveryEntropyCheckDismissed(
        state,
        deviceId,
    );
    const isDeviceAuthenticityEnabledAndFailed =
        isDeviceAuthenticityCheckEnabled && isDeviceAuthenticityCheckFailed;

    if (isDeviceAuthenticityEnabledAndFailed) return 'device-authenticity';
    if (isEntropyCheckEnabledAndFailed) return 'entropy';

    // All the following checks are dismissable together by a shared mechanism
    if (!isFirmwareAuthenticityCheckDismissed) {
        if (isDeviceIdCheckEnabledAndFailed) return 'device-id';
        if (isDeviceInvariabilityEnabledAndFailed) return 'device-invariability';
        if (hasFirmwareAuthenticityCheckHardFailed) return 'firmware-authenticity';
    }

    // Discovery entropy check is dismissible separately.
    if (isDiscoveryEntropyCheckEnabledAndFailed && !isDiscoveryEntropyCheckDismissed) {
        return 'entropy-discovery';
    }

    return null;
};
