import { type UnknownAction } from '@reduxjs/toolkit';

import { deviceActions, selectSelectedDevice } from '@suite-common/device';
import { selectIsAnyDeviceCheckRequired } from '@suite-common/device-authenticity';
import { type FirmwareRootState, firmwareActions, selectFirmware } from '@suite-common/firmware';
import { isDeviceAcquired } from '@suite-common/suite-utils';
import { periodicCheckTokenDefinitionsThunk } from '@suite-common/token-definitions';
import {
    type WalletCoreCompoundRootState,
    changeCoinVisibilityThunk,
    changeNetworks,
    deleteDiscoveryThunk,
    selectDiscoveryForSelectedDevice,
    selectIsAnyNetworkEnabled,
    selectIsBitcoinEnabled,
    selectRediscoveryReason,
    startOrRestartDiscoveryThunk,
    updateDiscoveryMatcher,
} from '@suite-common/wallet-core';
import {
    type NativeDeviceRootState,
    selectCompromisedDeviceFailedCheck,
    selectIsFirmwareUpdateRequiredInApp,
} from '@suite-native/device';
import { nativeFirmwareActions, selectIsFirmwareInstallationRunning } from '@suite-native/firmware';
import { isPassphraseDiscoveryFailure } from '@suite-native/passphrase';
import { selectIsDeviceAuthenticityCheckEnabled } from '@suite-native/settings';
import { hasBitcoinOnlyFirmware } from '@trezor/device-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMiddlewareWithExtraDeps } from '@trezor/redux-utils';

import { getDiscoveryTrigger } from './getDiscoveryTrigger';
import {
    type PendingCoinVisibilityRootState,
    addPendingCoinVisibility,
    clearPendingCoinVisibility,
    selectPendingCoinVisibilitySymbols,
} from './pendingCoinVisibilitySlice';

type DiscoveryMiddlewareState = NativeDeviceRootState &
    FirmwareRootState &
    PendingCoinVisibilityRootState &
    WalletCoreCompoundRootState;

export const prepareDiscoveryMiddleware = createMiddlewareWithExtraDeps<
    void,
    UnknownAction,
    DiscoveryMiddlewareState
>((action, { dispatch, next, getState }) => {
    if (deviceActions.forgetDevice.match(action) && action.payload.device.state?.staticSessionId) {
        dispatch(deleteDiscoveryThunk(action.payload.device.path));
    }

    // Both Continue and the screen cleanup can clear the flag. Only the transition ends the flow.
    const isLeavingFirmwareInstallation =
        nativeFirmwareActions.setIsFirmwareInstallationRunning.match(action) &&
        !action.payload &&
        selectIsFirmwareInstallationRunning(getState());

    next(action);
    const device = selectSelectedDevice(getState());
    if (!device) return action;

    const isFirmwareUpdateRequired = selectIsFirmwareUpdateRequiredInApp(getState());
    const isAnyNetworkEnabled = selectIsAnyNetworkEnabled(getState());
    const isBitcoinEnabled = selectIsBitcoinEnabled(getState());

    // Discovery must not be started while the compromised device warning is shown,
    // but an already running discovery is allowed to finish.
    const failedCheck = selectCompromisedDeviceFailedCheck(getState(), device);
    if (failedCheck !== null) return action;

    // Clear pending coins on discovery success, revert on passphrase failure
    if (updateDiscoveryMatcher.match(action)) {
        const discoveryStatus = action.payload?.status;

        if (discoveryStatus?.status === 'complete') {
            dispatch(clearPendingCoinVisibility());
        } else if (isPassphraseDiscoveryFailure(discoveryStatus)) {
            const pendingSymbols = selectPendingCoinVisibilitySymbols(getState());

            for (const symbol of pendingSymbols) {
                dispatch(changeCoinVisibilityThunk({ symbol, shouldBeVisible: false }));
            }

            dispatch(clearPendingCoinVisibility());
        }
    }

    // ensure that BTC is enabled when device with BTC-only firmware is connected
    // (it could have been disabled via some other device with universal firmware)
    if (deviceActions.selectDevice.match(action)) {
        const newDevice = action.payload;
        if (newDevice?.connected && hasBitcoinOnlyFirmware(newDevice)) {
            if (!isBitcoinEnabled) {
                dispatch(
                    changeCoinVisibilityThunk({
                        symbol: asNetworkSymbol('btc'),
                        shouldBeVisible: true,
                        discoveryTrigger: 'device-connect',
                    }),
                );
            }
        }
    }

    // if we changed enabled networks, check for token definitions right away
    if (changeNetworks.match(action)) {
        dispatch(periodicCheckTokenDefinitionsThunk());
    }

    // THP confirmation can close before Connect returns. Only success produces a device check.
    const didFirmwareUpdateFail =
        firmwareActions.setStatus.match(action) && action.payload === 'error';
    const trigger =
        (isLeavingFirmwareInstallation || didFirmwareUpdateFail) && device.mode === 'normal'
            ? 'unblocked'
            : getDiscoveryTrigger(action);

    if (trigger !== undefined) {
        // Unlocking for discovery can block Connect. Wait for both the update and the UI,
        // including the gap between a failed attempt and a retry.
        const firmwareStatus = selectFirmware(getState()).status;
        if (
            selectIsFirmwareInstallationRunning(getState()) ||
            firmwareStatus === 'started' ||
            firmwareStatus === 'thp-pairing'
        ) {
            return action;
        }

        // Discovery is delayed while interactive device checks are pending (device onboarding flow is displayed).
        const isAnyDeviceCheckRequired = selectIsAnyDeviceCheckRequired(
            getState(),
            device,
            selectIsDeviceAuthenticityCheckEnabled(getState()),
        );

        if (
            isAnyNetworkEnabled &&
            !isFirmwareUpdateRequired &&
            device.connected &&
            isDeviceAcquired(device) &&
            !isAnyDeviceCheckRequired
        ) {
            // Track every enabled coin for revert on passphrase failure
            if (
                changeCoinVisibilityThunk.fulfilled.match(action) &&
                action.meta.arg?.shouldBeVisible === true
            ) {
                dispatch(addPendingCoinVisibility(action.meta.arg.symbol));
            }

            // Don't restart discovery when reverting after passphrase failure (we dispatch
            // changeCoinVisibility(false) for each pending coin, which would retrigger discovery).
            const isRevertingAfterPassphraseFailure =
                changeCoinVisibilityThunk.fulfilled.match(action) &&
                action.meta.arg?.shouldBeVisible === false &&
                isPassphraseDiscoveryFailure(selectDiscoveryForSelectedDevice(getState()));

            const rediscoveryReason = selectRediscoveryReason(getState(), device);
            if (rediscoveryReason && !isRevertingAfterPassphraseFailure) {
                dispatch(
                    startOrRestartDiscoveryThunk({
                        trigger: trigger === 'unblocked' ? rediscoveryReason : trigger,
                    }),
                );
            }
        }
    }

    return action;
});
