import {
    type AddMiddleware,
    type DevToolsEnhancerOptions,
    configureStore,
    createDynamicMiddleware,
} from '@reduxjs/toolkit';

import { MODAL_OPEN_USER_CONTEXT } from '@suite/modal';
import { type ReduxLoggerControl } from '@suite/settings';
import { type ExtraDependenciesStatic } from '@suite-common/extra-dependencies';
import { addLog } from '@suite-common/logger';
import { type TokenDefinitionsMiddlewareDeps } from '@suite-common/token-definitions';
import { isCodesignBuild } from '@trezor/env-utils';
import { type ReduxStoreWithThunk, createReduxExtra } from '@trezor/redux-utils';

import { type ReduxLoggerStorage, createReduxLogger } from './createReduxLogger';
import { type ExtraDependenciesSuite } from './extraDependencies';
import { type AppState, type SuiteRootReducer, getCustomMiddleware } from './store';
import { type SuiteServices } from './suiteServices';

export type ReduxStoreDeps = {
    reducer: SuiteRootReducer;
    extraDependencies: ExtraDependenciesStatic & TokenDefinitionsMiddlewareDeps;
    reduxLoggerStorage: ReduxLoggerStorage;
};

export type SuiteReduxStore = ReduxStoreWithThunk<AppState, ExtraDependenciesSuite>;

export type SuiteReduxStoreDep = { store: SuiteReduxStore };

export type ReduxStore = {
    store: SuiteReduxStore;
    injectServicesIntoReduxExtra: (services: SuiteServices) => void;
    /** Only non-codesign builds have it; the composition root exposes it as a service and on window. */
    reduxLoggerControl?: ReduxLoggerControl;
    /** Only non-codesign builds have it; the automation tools add their action log through it. */
    addAutomationMiddleware?: AddMiddleware<AppState>;
};

export type ReduxStoreDep = { reduxStore: ReduxStore };

/** Log entries are too frequent for the logger and the Redux DevTools extension. */
const loggerExcludedActions = [addLog.type];

const devTools: DevToolsEnhancerOptions | false =
    typeof window === 'object' &&
    '__REDUX_DEVTOOLS_EXTENSION_COMPOSE__' in window &&
    window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__
        ? {
              actionsDenylist: loggerExcludedActions,
          }
        : false;

/** The build inlines `REDUX_LOGGER_ENABLED` as "true", "false" or "" (not set). */
const getReduxLoggerOverride = () => {
    switch (process.env.REDUX_LOGGER_ENABLED) {
        case 'true':
            return true;
        case 'false':
            return false;
        default:
            return undefined;
    }
};

export const createReduxStore = (deps: ReduxStoreDeps): ReduxStore => {
    const { getExtra, thunkMiddleware, injectServicesIntoReduxExtra } = createReduxExtra<
        AppState,
        SuiteServices,
        ExtraDependenciesStatic & TokenDefinitionsMiddlewareDeps
    >({ extraDependencies: deps.extraDependencies });

    const reduxLogger = isCodesignBuild()
        ? undefined
        : createReduxLogger({
              excludedActionTypes: loggerExcludedActions,
              reduxLoggerStorage: deps.reduxLoggerStorage,
              isEnabledOverride: getReduxLoggerOverride(),
          });
    const automationMiddleware = isCodesignBuild()
        ? undefined
        : createDynamicMiddleware<AppState>();
    const customMiddleware = getCustomMiddleware(getExtra);
    // The logger goes last so that it sees every action after the other middleware ran.
    const middleware = reduxLogger
        ? [...customMiddleware, reduxLogger.middleware]
        : customMiddleware;

    const store = configureStore({
        reducer: deps.reducer,
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({
                thunk: false,
                immutableCheck: false,
                serializableCheck: {
                    ignoredActions: [MODAL_OPEN_USER_CONTEXT],
                    ignoredPaths: [
                        'modal.cancelOnDisconnect',
                        'modal.payload.decision.promise',
                        'modal.payload.decision.resolve',
                        'modal.payload.decision.reject',
                    ],
                },
            })
                // The automation slot goes before the app's middleware, which can stop an action.
                .prepend(
                    thunkMiddleware,
                    ...(automationMiddleware ? [automationMiddleware.middleware] : []),
                )
                .concat(middleware),
        devTools,
    });

    return {
        store,
        injectServicesIntoReduxExtra,
        reduxLoggerControl: reduxLogger?.control,
        addAutomationMiddleware: automationMiddleware?.addMiddleware,
    };
};
