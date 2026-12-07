import { type ReadonlyStore } from '@evolu/common';
import { type SyncConnection, type SyncState } from '@evolu/common/local-first';

import { type UpdateRelayConnectionStatus } from '@suite-common/suite-sync';

export type SubscribeRelayConnectionStatusDeps = {
    syncState: ReadonlyStore<SyncState | null>;
    updateRelayConnectionStatus: UpdateRelayConnectionStatus;
};

const getError = (connection: SyncConnection | undefined) =>
    connection !== undefined && 'error' in connection ? connection.error : null;

/** Reports every change of Evolu's relay connections as a Suite relay connection event. */
export const subscribeRelayConnectionStatus = ({
    syncState,
    updateRelayConnectionStatus,
}: SubscribeRelayConnectionStatusDeps) => {
    let previousConnections = new Map<string, SyncConnection>();

    const report = () => {
        const connections = new Map<string, SyncConnection>(
            (syncState.get()?.transports ?? []).map(({ label, connection }) => [label, connection]),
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
