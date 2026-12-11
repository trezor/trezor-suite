import { type UnknownAction, isAnyOf } from '@reduxjs/toolkit';

import { type WithSuiteSyncState, setSuiteSyncRelayUrl } from '@suite-common/suite-sync';
import { enforceQuotaManagerUpdated } from '@suite-common/suite-sync-quota-manager';
import { type WithServices, createMiddlewareWithExtraDeps } from '@trezor/redux-utils';

import { type WardStorageDep } from './createWardStorage';

type WardStorageMiddlewareDeps = WithServices<WardStorageDep>;
type WardStorageMiddlewareState = WithSuiteSyncState;

const selectSuiteSyncOwners = (state: WithSuiteSyncState) => state.suiteSync.suiteSyncOwners;

/**
 * Keeps the WARD stores in step with Suite Sync: an owner closes once no device in state derives
 * it (forget, Suite Sync off, an owner replaced), and owners move with Suite Sync's relay
 * settings, which `changeRelayUrl` applies to Suite Sync's own storages only.
 */
export const prepareWardStorageMiddleware = createMiddlewareWithExtraDeps<
    WardStorageMiddlewareDeps,
    UnknownAction,
    WardStorageMiddlewareState
>((action, { next, getState, extra }) => {
    const previousSuiteSyncOwners = selectSuiteSyncOwners(getState());
    const result = next(action);

    if (selectSuiteSyncOwners(getState()) !== previousSuiteSyncOwners) {
        extra.services.wardStorage.reconcileOwners();
    }

    if (isAnyOf(setSuiteSyncRelayUrl, enforceQuotaManagerUpdated)(action)) {
        extra.services.wardStorage.refreshRelays();
    }

    return result;
});
