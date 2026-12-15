import { type RouterRootState, selectRouterApp } from '@suite/router';
import {
    selectAreDeviceMetaChecksEnabled,
    selectIsEntropyCheckEnabled,
    selectIsFirmwareHashCheckEnabled,
    selectIsFirmwareRevisionCheckEnabled,
} from '@suite/settings';
import {
    getIsDeviceIdValid,
    selectDeviceByKey,
    selectIsDiscoveryEntropyCheckDismissed,
    selectIsFirmwareAuthenticityCheckDismissed,
} from '@suite-common/device';
import {
    getFirmwareAuthenticityCheckErrors,
    getIsHardHashCheckError,
    getIsHardRevisionCheckError,
    getIsRetriableRevisionCheckError,
    getIsSkippedHashCheckError,
    getIsSkippedRevisionCheckError,
} from '@suite-common/firmware-authenticity';
import { Feature, selectIsFeatureDisabled } from '@suite-common/message-system';
import {
    selectIsDeviceInvariabilityCheckSuccess,
    selectIsDiscoveryEntropyCheckFailed,
    selectIsEntropyCheckFailed,
} from '@suite-common/persistent-device-data';
import { type DeviceKey } from '@suite-common/suite-types';

import { SHOULD_ROUTER_APP_SKIP_AUTHENTICITY_CHECKS } from './config';
import type { AuthenticityChecksRootState } from './types';

export const selectFirmwareRevisionCheckErrorIfEnabled = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
) => {
    const device = selectDeviceByKey(state, deviceKey);
    const { revisionCheckError } = getFirmwareAuthenticityCheckErrors(device);
    if (revisionCheckError === null) return null;
    if (getIsSkippedRevisionCheckError(revisionCheckError)) return null;

    const isFirmwareRevisionCheckDisabled = !selectIsFirmwareRevisionCheckEnabled(state);
    if (isFirmwareRevisionCheckDisabled) return null;

    const isDisabledByMessageSystem = selectIsFeatureDisabled(state, Feature.firmwareRevisionCheck);
    if (isDisabledByMessageSystem) return null;

    return revisionCheckError;
};

export const selectShouldRetryFirmwareRevisionCheckError = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
): boolean =>
    getIsRetriableRevisionCheckError(selectFirmwareRevisionCheckErrorIfEnabled(state, deviceKey));

export const selectFirmwareHashCheckErrorIfEnabled = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
) => {
    const device = selectDeviceByKey(state, deviceKey);
    const { hashCheckError } = getFirmwareAuthenticityCheckErrors(device);
    if (hashCheckError === null) return null;
    if (getIsSkippedHashCheckError(hashCheckError)) return null;

    const isFirmwareHashCheckDisabled = !selectIsFirmwareHashCheckEnabled(state);
    if (isFirmwareHashCheckDisabled) return null;

    const isDisabledByMessageSystem = selectIsFeatureDisabled(state, Feature.firmwareHashCheck);
    if (isDisabledByMessageSystem) return null;

    if (
        hashCheckError === 'other-error' &&
        selectIsFeatureDisabled(state, Feature.firmwareHashCheckOtherError)
    ) {
        return null;
    }

    if (
        hashCheckError === 'takes-too-long' &&
        selectIsFeatureDisabled(state, Feature.firmwareHashCheckTimeout)
    ) {
        return null;
    }

    return hashCheckError;
};

/**
 * Determine hard failure of either of firmware authenticity checks to block access to device.
 */
export const selectIsFirmwareAuthenticityCheckEnabledAndHardFailed = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
) => {
    const revisionError = selectFirmwareRevisionCheckErrorIfEnabled(state, deviceKey);
    const hashError = selectFirmwareHashCheckErrorIfEnabled(state, deviceKey);

    return getIsHardRevisionCheckError(revisionError) || getIsHardHashCheckError(hashError);
};

/**
 * Return true if entropy check has failed and is not disabled via settings nor message system.
 */
export const selectIsEntropyCheckEnabledAndFailed = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
) => {
    const device = selectDeviceByKey(state, deviceKey);
    const isEntropyCheckEnabled = selectIsEntropyCheckEnabled(state);
    const isDisabledByMessageSystem = selectIsFeatureDisabled(state, Feature.entropyCheck);
    const isEntropyCheckFailed = selectIsEntropyCheckFailed(state, device?.id);

    return isEntropyCheckEnabled && !isDisabledByMessageSystem && isEntropyCheckFailed;
};

/**
 * Return true if discovery entropy check has failed and is not disabled via settings nor message system.
 * Dismissal is not taken into account.
 */
export const selectIsDiscoveryEntropyCheckEnabledAndFailed = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
) => {
    const device = selectDeviceByKey(state, deviceKey);
    const isEntropyCheckEnabled = selectIsEntropyCheckEnabled(state);
    // Discovery check relies on the wallet creation check, so it's disabled by both flags.
    const isDisabledByMessageSystem =
        selectIsFeatureDisabled(state, Feature.entropyCheckDiscovery) ||
        selectIsFeatureDisabled(state, Feature.entropyCheck);
    const isDiscoveryEntropyCheckFailed = selectIsDiscoveryEntropyCheckFailed(state, device?.id);

    return isEntropyCheckEnabled && !isDisabledByMessageSystem && isDiscoveryEntropyCheckFailed;
};

export const selectIsDiscoveryEntropyCheckEnabledAndUndismissedFailed = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
) => {
    const device = selectDeviceByKey(state, deviceKey);
    const isDismissed = selectIsDiscoveryEntropyCheckDismissed(state, device?.id);

    return !isDismissed && selectIsDiscoveryEntropyCheckEnabledAndFailed(state, deviceKey);
};

/**
 * Whether any of the dismissable checks is failing and not dismissed.
 * This selector is intended to alter the UI after dismissing a dismissable check, e.g. disable trade with a warning.
 * TODO rename, include other checks for completeness.
 */
export function selectIsDeviceCompromised(
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
): boolean {
    const revisionError = selectFirmwareRevisionCheckErrorIfEnabled(state, deviceKey);
    const hashError = selectFirmwareHashCheckErrorIfEnabled(state, deviceKey);
    const isDiscoveryEntropyCheckFailed = selectIsDiscoveryEntropyCheckEnabledAndFailed(
        state,
        deviceKey,
    );

    return revisionError !== null || hashError !== null || isDiscoveryEntropyCheckFailed;
}

export const selectIsDeviceIdCheckEnabledAndFailed = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
) => {
    const device = selectDeviceByKey(state, deviceKey);
    const areDeviceMetaChecksEnabled = selectAreDeviceMetaChecksEnabled(state);
    const isDisabledByMessageSystem = selectIsFeatureDisabled(state, Feature.idCheck);
    const isDeviceIdValid = getIsDeviceIdValid(device);

    return areDeviceMetaChecksEnabled && !isDisabledByMessageSystem && !isDeviceIdValid;
};

export const selectIsDeviceInvariabilityEnabledAndFailed = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
) => {
    const device = selectDeviceByKey(state, deviceKey);
    const areDeviceMetaChecksEnabled = selectAreDeviceMetaChecksEnabled(state);
    const isDisabledByMessageSystem = selectIsFeatureDisabled(state, Feature.invariabilityCheck);
    const isDeviceInvariabilityCheckSuccess = selectIsDeviceInvariabilityCheckSuccess(
        state,
        device,
    );

    return (
        areDeviceMetaChecksEnabled &&
        !isDisabledByMessageSystem &&
        !isDeviceInvariabilityCheckSuccess
    );
};

/**
 * Whether to display the Device Compromised Screen for failed non-interactive checks,
 * i.e. checks that run automatically, without prompting the user, as part of certain flows.
 * Their results may be session-scoped, or persisted from the past.
 * For the interactive checks, see `selectShouldEnterInteractiveDeviceChecks`
 *
 * - FW revision & hash check: they always rerun when a device is connected, or persisted for a remembered wallet.
 * - Entropy check: once a result is persisted, it can never be changed.
 * - Id check & invariability check: are derived solely from redux state in Suite.
 */
export const selectShouldDisplayDeviceCompromised = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
): boolean => {
    // Entropy check won't be performed if disabled but we must also check it here to avoid showing the UI when the failed state is stored in database.
    const isEntropyCheckEnabledAndFailed = selectIsEntropyCheckEnabledAndFailed(state, deviceKey);
    // Entropy check is not dismissible.
    if (isEntropyCheckEnabledAndFailed) return true;

    // The following checks are dismissible together by a shared mechanism.
    const device = selectDeviceByKey(state, deviceKey);
    const isFirmwareAuthenticityCheckDismissed = selectIsFirmwareAuthenticityCheckDismissed(
        state,
        device?.id,
    );
    if (!isFirmwareAuthenticityCheckDismissed) {
        const isDeviceIdCheckFailed = selectIsDeviceIdCheckEnabledAndFailed(state, deviceKey);
        const isDeviceInvariabilityCheckFailed = selectIsDeviceInvariabilityEnabledAndFailed(
            state,
            deviceKey,
        );
        const isFirmwareCheckEnabledAndFailed =
            selectIsFirmwareAuthenticityCheckEnabledAndHardFailed(state, deviceKey);

        if (
            isDeviceIdCheckFailed ||
            isDeviceInvariabilityCheckFailed ||
            isFirmwareCheckEnabledAndFailed
        ) {
            return true;
        }
    }

    // Discovery entropy check is dismissible separately.
    return selectIsDiscoveryEntropyCheckEnabledAndUndismissedFailed(state, deviceKey);
};

export const selectShouldRouterAppSkipAuthenticityCheck = (state: RouterRootState): boolean =>
    SHOULD_ROUTER_APP_SKIP_AUTHENTICITY_CHECKS[selectRouterApp(state)];

export const selectShouldDisplayDeviceCompromisedOnRoute = (
    state: AuthenticityChecksRootState,
    deviceKey: DeviceKey | undefined,
): boolean =>
    !selectShouldRouterAppSkipAuthenticityCheck(state) &&
    selectShouldDisplayDeviceCompromised(state, deviceKey);
