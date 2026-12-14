import { type UnknownAction } from '@reduxjs/toolkit';

import { deviceActions, selectSelectedDevice } from '@suite-common/device';
import { selectIsAnyDeviceCheckRequired } from '@suite-common/device-authenticity';
import { type FirmwareRootState, selectFirmware } from '@suite-common/firmware';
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
    selectShouldRediscover,
    startOrRestartDiscoveryThunk,
    updateDiscoveryMatcher,
} from '@suite-common/wallet-core';
import {
    type NativeDeviceRootState,
    selectCompromisedDeviceFailedCheck,
    selectIsFirmwareUpdateRequiredInApp,
} from '@suite-native/device';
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

    // We need to wait until `authorizeDeviceThunk` action is fulfilled, because we need
    // to know the device state when starting discovery of newly authorized device.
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

    const trigger = getDiscoveryTrigger(action);

    if (trigger !== undefined) {
        // Discovery is delayed while interactive device checks are pending (device onboarding flow is displayed).
        const isAnyDeviceCheckRequired = selectIsAnyDeviceCheckRequired(
            getState(),
            device,
            selectIsDeviceAuthenticityCheckEnabled(getState()),
        );
        // A device that reconnects without a state during the installation would be authorized
        // while Connect still has to finish the update on it. Discovery is triggered again by
        // `setDeviceVisualCheckSuccess` once the status is 'done'.
        const firmwareStatus = selectFirmware(getState()).status;
        const isFirmwareBeingInstalled =
            firmwareStatus === 'started' || firmwareStatus === 'thp-pairing';

        if (
            isAnyNetworkEnabled &&
            !isFirmwareUpdateRequired &&
            !isFirmwareBeingInstalled &&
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

            const shouldRediscover = selectShouldRediscover(getState(), device);
            if (shouldRediscover && !isRevertingAfterPassphraseFailure) {
                dispatch(startOrRestartDiscoveryThunk({ trigger }));
            }
        }
    }

    return action;
});
