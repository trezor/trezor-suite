import { type UnknownAction } from '@reduxjs/toolkit';

import { deviceActions, selectSelectedDevice } from '@suite-common/device';
import { selectIsAnyDeviceCheckRequired } from '@suite-common/device-authenticity';
import { isDeviceAcquired } from '@suite-common/suite-utils';
import { periodicCheckTokenDefinitionsThunk } from '@suite-common/token-definitions';
import {
    type WalletCoreCompoundRootState,
    changeCoinVisibilityThunk,
    changeNetworks,
    deleteDiscoveryMatcher,
    deleteDiscoveryThunk,
    discoveryActions,
    selectDiscoveryForSelectedDevice,
    selectIsAnyNetworkEnabled,
    selectIsBitcoinEnabled,
    selectShouldRediscover,
    startOrRestartDiscoveryThunk,
    updateDiscoveryMatcher,
} from '@suite-common/wallet-core';
import { type DiscoveryStatus } from '@suite-common/wallet-types';
import {
    type NativeDeviceRootState,
    selectCompromisedDeviceFailedCheck,
    selectIsFirmwareUpdateRequiredInApp,
} from '@suite-native/device';
import { isPassphraseDiscoveryFailure } from '@suite-native/passphrase';
import {
    type DiscoveryPerformanceOutcome,
    finishDiscoveryPerformanceTransaction,
    startDiscoveryPerformanceTransaction,
} from '@suite-native/sentry';
import { selectDeviceAuthenticityCheckSettings } from '@suite-native/settings';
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
    PendingCoinVisibilityRootState &
    WalletCoreCompoundRootState;

const DISCOVERY_PERFORMANCE_OUTCOMES: Record<
    Exclude<DiscoveryStatus['status'], 'progress'>,
    DiscoveryPerformanceOutcome | undefined
> = {
    starting: undefined,
    'enter-passphrase': undefined,
    complete: 'complete',
    // Account discovery has already finished when waiting for empty-passphrase confirmation;
    // finishing here excludes the confirmation prompt wait time and prevents a leak on mismatch.
    'confirm-empty-passphrase': 'complete',
    failed: 'failed',
    cancelled: 'cancelled',
    'passphrase-mismatch': 'cancelled',
    'passphrase-duplicate': 'cancelled',
};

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

    if (updateDiscoveryMatcher.match(action)) {
        const { status, path } = action.payload;

        // Start on `progress` rather than `starting`/`enter-passphrase` so initial passphrase entry time is excluded.
        // Known limitation: `runAdditionalDiscoveryThunk` (retry, add-account, restart) emits its first
        // `progress` only after the first account lookup, so those runs are reported shorter than they are,
        // and runs that fail before the first account are not reported at all.
        if (status.status === 'progress') {
            startDiscoveryPerformanceTransaction(path);
        } else {
            const outcome = DISCOVERY_PERFORMANCE_OUTCOMES[status.status];

            if (outcome !== undefined) {
                finishDiscoveryPerformanceTransaction(path, outcome);
            }
        }
    } else if (
        // Forgetting a device (`deleteDiscovery`) or restarting discovery (`startDiscovery`)
        // can end an in-progress run without emitting a terminal `updateDiscovery` action.
        discoveryActions.startDiscovery.match(action) ||
        deleteDiscoveryMatcher.match(action)
    ) {
        finishDiscoveryPerformanceTransaction(action.payload.path, 'cancelled');
    }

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
            selectDeviceAuthenticityCheckSettings(getState()),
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

            const shouldRediscover = selectShouldRediscover(getState(), device);
            if (shouldRediscover && !isRevertingAfterPassphraseFailure) {
                dispatch(startOrRestartDiscoveryThunk({ trigger }));
            }
        }
    }

    return action;
});
