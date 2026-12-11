import { createConsole, createOwnerWebSocketTransport } from '@evolu/common';
import { createRun, createEvoluDeps as createWebEvoluDeps } from '@evolu/web';
import { type Dispatch } from '@reduxjs/toolkit';

import { type WardEvoluHost } from '@suite/ward-storage';
import { type UpdateRelayConnectionStatus } from '@suite-common/suite-sync';
import {
    createEvoluInstanceFactory,
    createEvoluStorageFactory,
    subscribeEvoluErrors,
} from '@suite-common/suite-sync-evolu';
import { type CreateSuiteStorage } from '@suite-common/suite-sync-storage';
import { type SubscribeSuiteSyncInternalErrorHandler } from '@suite-common/suite-sync-types';

import { createOnSharedWorkerUnsupported } from './createOnSharedWorkerUnsupported';
import { createWardEvoluHost } from './createWardEvoluHost';
import { subscribeRelayConnectionStatus } from './subscribeRelayConnectionStatus';

export type EvoluDeps = {
    createSuiteStorage: CreateSuiteStorage;
    subscribeError: SubscribeSuiteSyncInternalErrorHandler;
    wardEvoluHost: WardEvoluHost;
};

export type EvoluDepsFactoryDeps = {
    dispatch: Dispatch;
    updateRelayConnectionStatus: UpdateRelayConnectionStatus;
};

export const createEvoluDeps = (deps: EvoluDepsFactoryDeps): EvoluDeps => {
    const evoluDeps = createWebEvoluDeps({
        // Evolu would log its failures with console.error, which Sentry captures once per open tab.
        // Suite reports them through evoluError and syncState instead.
        console: createConsole({ level: 'silent' }),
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
    // One deps for Suite Sync and WARD: a second one would reach the same shared worker anyway.
    const wardEvoluHost = createWardEvoluHost({ run, createOwnerWebSocketTransport });

    return { createSuiteStorage, subscribeError, wardEvoluHost };
};
