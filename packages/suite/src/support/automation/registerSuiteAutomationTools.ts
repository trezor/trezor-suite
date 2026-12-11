import {
    ACTION_LOG_CAPACITY,
    createActionLog,
    createAutomationTools,
    isAutomationToolsEnabled,
    registerToolDiscovery,
} from '@suite/automation-tools';
import { selectDeviceThunk } from '@suite-common/device';

import { createEmptyStoragePayload } from '#src/storage/createEmptyStoragePayload';

import { createSeedStorage } from './createSeedStorage';
import { type SuiteAutomationToolsDeps } from './registerSuiteAutomationToolsTypes';

/**
 * Registers the `suite` tool group; returns the function that removes the listener.
 * Registers nothing with the gate off, so a codesigned build neither answers nor records actions.
 * The action log records from now on: actions dispatched before the tools loaded are not in it.
 */
export const registerSuiteAutomationTools = (deps: SuiteAutomationToolsDeps) => {
    if (!isAutomationToolsEnabled()) {
        return () => {};
    }

    const actionLog = createActionLog({
        now: () => performance.now(),
        capacity: ACTION_LOG_CAPACITY,
    });
    deps.addAutomationMiddleware?.(actionLog.middleware);

    return registerToolDiscovery(
        createAutomationTools({
            store: deps.store,
            services: {
                store: deps.store,
                connect: deps.connect,
                desktopApi: deps.desktopApi,
                history: deps.history,
            },
            getStorageDefaults: createEmptyStoragePayload,
            seedStorage: createSeedStorage({
                dispatch: deps.store.dispatch,
                getState: deps.store.getState,
                selectDevice: device => deps.store.dispatch(selectDeviceThunk({ device })),
            }),
            actionLog,
            document,
        }),
    );
};
