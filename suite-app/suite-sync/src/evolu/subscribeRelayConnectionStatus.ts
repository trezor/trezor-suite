import { type ReadonlyStore } from '@evolu/common';
import {
    type SyncConnection,
    type SyncState,
    type SyncTenantOwner,
    type SyncTransportId,
} from '@evolu/common/local-first';

import { type UpdateRelayConnectionStatus } from '@suite-common/suite-sync';
import { isSuiteSyncDatabaseName } from '@suite-common/suite-sync-evolu';

export type SubscribeRelayConnectionStatusDeps = {
    syncState: ReadonlyStore<SyncState | null>;
    updateRelayConnectionStatus: UpdateRelayConnectionStatus;
};

const getError = (connection: SyncConnection | undefined) =>
    connection !== undefined && 'error' in connection ? connection.error : null;

const getOwnerTransportIds = (owner: SyncTenantOwner) =>
    owner.type === 'Writable' ? owner.routes.map(route => route.transportId) : owner.transportIds;

/**
 * Transports that only databases other than Suite Sync's use, such as WARD's on the same Evolu
 * deps. They carry the same relay label as Suite Sync's, so they would otherwise show in Suite
 * Sync's relay status. A transport no database uses yet is kept: Evolu leaves an owner's routes
 * briefly empty while it claims them, and Suite Sync's status should not flicker meanwhile.
 */
const getOtherDatabasesTransportIds = (state: SyncState | null) => {
    const suiteSyncTransportIds = new Set<SyncTransportId>();
    const otherTransportIds = new Set<SyncTransportId>();

    state?.tenants.forEach(tenant => {
        if (tenant.type !== 'Active') return;

        const transportIds = isSuiteSyncDatabaseName(tenant.name)
            ? suiteSyncTransportIds
            : otherTransportIds;

        tenant.owners.forEach(owner =>
            getOwnerTransportIds(owner).forEach(transportId => transportIds.add(transportId)),
        );
    });

    suiteSyncTransportIds.forEach(transportId => otherTransportIds.delete(transportId));

    return otherTransportIds;
};

/** Reports every change of Suite Sync's relay connections as a Suite relay connection event. */
export const subscribeRelayConnectionStatus = ({
    syncState,
    updateRelayConnectionStatus,
}: SubscribeRelayConnectionStatusDeps) => {
    let previousConnections = new Map<string, SyncConnection>();

    const report = () => {
        const state = syncState.get();
        const otherDatabasesTransportIds = getOtherDatabasesTransportIds(state);
        const connections = new Map<string, SyncConnection>(
            (state?.transports ?? [])
                .filter(({ id }) => !otherDatabasesTransportIds.has(id))
                .map(({ label, connection }) => [label, connection]),
        );

        previousConnections.forEach((_, url) => {
            if (!connections.has(url)) {
                updateRelayConnectionStatus({ type: 'remove', url });
            }
        });

        connections.forEach((connection, url) => {
            const previous = previousConnections.get(url);
            const error = getError(connection);

            if (previous === undefined) {
                updateRelayConnectionStatus({ type: 'add', url });
            }

            if (connection.type === 'Open' && previous?.type !== 'Open') {
                updateRelayConnectionStatus({ type: 'connect', url });
            } else if (connection.type === 'Disconnected') {
                if (error !== null && error.at !== getError(previous)?.at) {
                    updateRelayConnectionStatus({ type: 'error', url, errorMessage: error.type });
                } else if (previous?.type !== 'Disconnected') {
                    updateRelayConnectionStatus({ type: 'disconnect', url });
                }
            }
        });

        previousConnections = connections;
    };

    report();

    return syncState.subscribe(report);
};
