import { type EvoluError, type ReadonlyStore } from '@evolu/common';
import {
    type SyncRouteError,
    type SyncState,
    syncStateToOwnerSyncStatus,
} from '@evolu/common/local-first';

import { asSuiteSyncOwnerId } from '@suite-common/suite-sync-storage';
import { type Errors, type SuiteSyncInternalErrorHandler } from '@suite-common/suite-sync-types';

import { isSuiteSyncDatabaseName } from './createEvoluInstance';

export type SubscribeEvoluErrorsDeps = {
    evoluError: ReadonlyStore<EvoluError | null>;
    syncState: ReadonlyStore<SyncState | null>;
};

const mapSyncRouteErrorToSuiteSyncError = (error: SyncRouteError): Errors =>
    error.type === 'ProtocolQuotaError'
        ? { type: 'RelayQuotaExceeded', ownerId: asSuiteSyncOwnerId(error.ownerId) }
        : { type: 'RelayOther', message: JSON.stringify(error) };

/**
 * Reports Evolu's app errors and each owner's relay errors. Evolu keeps a relay error in the
 * owner's sync status, where it stays across sync rounds, so each one is reported once. Evolu
 * retries a failed route once on its own, and the retry fails again with a newer error while
 * the first one is still being handled, so an owner's errors are not reported during handling.
 *
 * Only Suite Sync's databases are reported. Other databases on the same Evolu deps, such as
 * WARD's, sync owners Suite Sync does not fund, and their quota errors must not draw on a
 * device's Suite Sync quota. App errors carry no database, so they are all reported.
 */
export const subscribeEvoluErrors = (
    { evoluError, syncState }: SubscribeEvoluErrorsDeps,
    errorHandler: SuiteSyncInternalErrorHandler,
) => {
    evoluError.subscribe(() => {
        const error = evoluError.get();

        if (error !== null) {
            errorHandler({ type: 'RelayOther', message: JSON.stringify(error) });
        }
    });

    const reportedErrorTimes = new Map<string, number>();
    const ownersBeingHandled = new Set<string>();

    syncState.subscribe(() => {
        const state = syncState.get();

        state?.tenants.forEach(tenant => {
            if (tenant.type !== 'Active' || !isSuiteSyncDatabaseName(tenant.name)) return;

            tenant.owners.forEach(owner => {
                if (owner.type !== 'Writable') return;

                const status = syncStateToOwnerSyncStatus(state, tenant.name, owner.ownerId);

                if (status.type !== 'Error') return;

                const key = `${tenant.name}/${owner.ownerId}`;

                if (reportedErrorTimes.get(key) === status.error.at) return;

                reportedErrorTimes.set(key, status.error.at);

                if (ownersBeingHandled.has(key)) return;

                ownersBeingHandled.add(key);
                errorHandler(mapSyncRouteErrorToSuiteSyncError(status.error)).finally(() =>
                    ownersBeingHandled.delete(key),
                );
            });
        });
    });
};
