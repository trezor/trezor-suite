import { type UnknownAction } from 'redux';

import {
    type AuthenticityChecksRootState,
    selectShouldDisplayDeviceCompromised,
} from '@suite/authenticity-checks';
import { type DeviceLockRootState } from '@suite/device';
import { type RouterRootState } from '@suite/router';
import { selectDeviceAuthenticityCheckSettings } from '@suite/settings';
import { selectDeviceByKey, selectSelectedDeviceKey } from '@suite-common/device';
import { selectIsAnyDeviceCheckRequired } from '@suite-common/device-authenticity';
import { type ThpRootState, selectThpAutoconnectStep } from '@suite-common/thp';
import {
    type WalletCoreCompoundRootState,
    observeSelectedDeviceThunk,
    selectRediscoveryReason,
    startOrRestartDiscoveryThunk,
} from '@suite-common/wallet-core';
import { createMiddlewareWithExtraDeps } from '@trezor/redux-utils';

import {
    selectIsDeviceReadyToStartDiscovery,
    selectShouldRouterAppStartDiscovery,
} from './conditions';
import { getDiscoveryTrigger } from './getDiscoveryTrigger';

type DiscoveryMiddlewareState = AuthenticityChecksRootState &
    DeviceLockRootState &
    RouterRootState &
    ThpRootState &
    WalletCoreCompoundRootState;

export const prepareDiscoveryMiddleware = createMiddlewareWithExtraDeps<
    void,
    UnknownAction,
    DiscoveryMiddlewareState
>(async (action, { dispatch, next, getState }): Promise<UnknownAction> => {
    // Pass action to next middleware, meaning that the code below runs *only after* the action has been completely processed in Redux.
    // Note: TS says next(action) generally isn't async, but the action may return anything; sometimes it's a Promise → needs to be awaited
    await next(action);

    const device = selectDeviceByKey(getState(), selectSelectedDeviceKey(getState()));
    if (!device) return action;

    const isObserveSelectedDeviceMatch = observeSelectedDeviceThunk.fulfilled.match(action);
    const { isDeviceBecomingAcquired, isDeviceBecomingConnected } = isObserveSelectedDeviceMatch
        ? action.payload
        : { isDeviceBecomingAcquired: false, isDeviceBecomingConnected: false };

    /*
     Start discovery only on the actions that map to a trigger:
    */
    const trigger = getDiscoveryTrigger({
        action,
        isDeviceBecomingAcquired,
        isDeviceBecomingConnected,
    });
    if (trigger === undefined) return action;

    /*
     The following conditions always block discovery:
    */

    // 1. Discovery should only start on certain apps
    if (!selectShouldRouterAppStartDiscovery(getState())) return action;

    // 2. Device must be idle, not locked.
    const isDeviceReady = selectIsDeviceReadyToStartDiscovery(
        getState(),
        isDeviceBecomingAcquired,
        device.key,
    );
    if (!isDeviceReady) return action;

    // 3. Discovery must be blocked while the compromised device warning is shown.
    if (selectShouldDisplayDeviceCompromised(getState(), device.key)) return action;

    // 4. Discovery is delayed while interactive device checks are pending.
    const isAnyDeviceCheckRequired = selectIsAnyDeviceCheckRequired(
        getState(),
        device,
        selectDeviceAuthenticityCheckSettings(getState()),
    );
    if (isAnyDeviceCheckRequired) return action;

    // 5. Discovery must be delayed if THP Autoconnect modal is open, because it is the only THP step that takes place
    //    *after* device acquisition, and also needs device interaction to complete (would block discovery).
    const isTHPAutoconnectModal = selectThpAutoconnectStep(getState()) === 'AutoconnectInfo';
    if (isTHPAutoconnectModal) return action;

    // 6. Nothing to discover (discovery would be no-op). It's intentionally checked only after the action matched
    // a trigger, so it won't be called on every action, because the selector is expensive and not viable for memoization.
    const rediscoveryReason = selectRediscoveryReason(getState(), device);
    if (rediscoveryReason === undefined) return action;
    dispatch(
        startOrRestartDiscoveryThunk({
            trigger: trigger === 'unblocked' ? rediscoveryReason : trigger,
        }),
    );

    return action;
});
