import {
    type EvoluError,
    Millis,
    Name,
    createId,
    createStore,
    testCreateDeps,
} from '@evolu/common';
import { RelayUrl, type SyncState, testAppOwner } from '@evolu/common/local-first';

import { asSuiteSyncOwnerId } from '@suite-common/suite-sync-storage';
import { type SuiteSyncInternalErrorHandler } from '@suite-common/suite-sync-types';
import { createDeferred } from '@trezor/utils';

import { SUITE_SYNC_APP_NAME } from './createEvoluInstance';
import { subscribeEvoluErrors } from './subscribeEvoluErrors';

const suiteSyncDatabaseName = Name.orThrow(`${SUITE_SYNC_APP_NAME}-database`);

const transportId = createId<'SyncTransport'>(testCreateDeps());

const createQuotaErrorState = (at: number): SyncState => ({
    transports: [
        {
            type: 'WebSocket',
            id: transportId,
            label: RelayUrl.orThrow('wss://relay.example/'),
            connection: { type: 'Open', openedAt: Millis.orThrow(1000), error: null },
        },
    ],
    tenants: [
        {
            type: 'Active',
            name: suiteSyncDatabaseName,
            owners: [
                {
                    type: 'Writable',
                    ownerId: testAppOwner.id,
                    routes: [
                        {
                            type: 'Pending',
                            transportId,
                            failure: {
                                type: 'ProtocolQuotaError',
                                ownerId: testAppOwner.id,
                                at: Millis.orThrow(at),
                            },
                            skippedError: null,
                            completeAt: null,
                            lastSentAt: null,
                            lastReceivedAt: null,
                        },
                    ],
                },
            ],
        },
    ],
});

const quotaExceeded = {
    type: 'RelayQuotaExceeded',
    ownerId: asSuiteSyncOwnerId(testAppOwner.id),
};

const flushPromises = () => new Promise(resolve => setTimeout(resolve, 0));

const setup = () => {
    const evoluError = createStore<EvoluError | null>(null);
    const syncState = createStore<SyncState | null>(null);
    const handling = createDeferred<void, undefined>(undefined);
    const errorHandler = jest.fn<
        ReturnType<SuiteSyncInternalErrorHandler>,
        Parameters<SuiteSyncInternalErrorHandler>
    >(() => handling.promise);

    subscribeEvoluErrors({ evoluError, syncState }, errorHandler);

    return { syncState, handling, errorHandler };
};

describe('subscribeEvoluErrors', () => {
    it('reports an owner quota error as RelayQuotaExceeded', () => {
        const { syncState, errorHandler } = setup();

        syncState.set(createQuotaErrorState(3000));

        expect(errorHandler.mock.calls).toEqual([[quotaExceeded]]);
    });

    it('reports one error once, however often the sync state changes', () => {
        const { syncState, errorHandler } = setup();

        syncState.set(createQuotaErrorState(3000));
        syncState.set(createQuotaErrorState(3000));

        expect(errorHandler).toHaveBeenCalledTimes(1);
    });

    it('does not report the failed automatic retry while the previous error is being handled', () => {
        const { syncState, errorHandler } = setup();

        syncState.set(createQuotaErrorState(3000));
        syncState.set(createQuotaErrorState(3100));

        expect(errorHandler).toHaveBeenCalledTimes(1);
    });

    it('reports a newer error once the previous one is handled', async () => {
        const { syncState, handling, errorHandler } = setup();
        syncState.set(createQuotaErrorState(3000));

        handling.resolve();
        await flushPromises();
        syncState.set(createQuotaErrorState(5000));

        expect(errorHandler.mock.calls).toEqual([[quotaExceeded], [quotaExceeded]]);
    });
});
