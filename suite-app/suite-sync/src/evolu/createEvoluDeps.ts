import { createOwnerWebSocketTransport } from '@evolu/common';
import { createRun, createEvoluDeps as createWebEvoluDeps } from '@evolu/web';
import { type Dispatch } from '@reduxjs/toolkit';

import { type UpdateRelayConnectionStatus } from '@suite-common/suite-sync';
import {
    createEvoluInstanceFactory,
    createEvoluStorageFactory,
    subscribeEvoluErrors,
} from '@suite-common/suite-sync-evolu';
import { type CreateSuiteStorage } from '@suite-common/suite-sync-storage';
import { type SubscribeSuiteSyncInternalErrorHandler } from '@suite-common/suite-sync-types';

import { createOnSharedWorkerUnsupported } from './createOnSharedWorkerUnsupported';
import { subscribeRelayConnectionStatus } from './subscribeRelayConnectionStatus';

export type EvoluDeps = {
    createSuiteStorage: CreateSuiteStorage;
    subscribeError: SubscribeSuiteSyncInternalErrorHandler;
};

export type EvoluDepsFactoryDeps = {
    dispatch: Dispatch;
    updateRelayConnectionStatus: UpdateRelayConnectionStatus;
};

export const createEvoluDeps = (deps: EvoluDepsFactoryDeps): EvoluDeps => {
    const evoluDeps = createWebEvoluDeps({
        onSharedWorkerUnsupported: createOnSharedWorkerUnsupported({
            dispatch: deps.dispatch,
        }),
    });
    subscribeRelayConnectionStatus({
        syncState: evoluDeps.syncState,
        updateRelayConnectionStatus: deps.updateRelayConnectionStatus,
    });
    const run = createRun(evoluDeps);
    const createSuiteStorage = createEvoluStorageFactory({
        evoluInstanceFactory: createEvoluInstanceFactory({ run }),
        createOwnerWebSocketTransport,
    });
    const subscribeError: SubscribeSuiteSyncInternalErrorHandler =
        suiteSyncInternalErrorHandler => {
            subscribeEvoluErrors(evoluDeps, suiteSyncInternalErrorHandler);
        };

    return { createSuiteStorage, subscribeError };
};
