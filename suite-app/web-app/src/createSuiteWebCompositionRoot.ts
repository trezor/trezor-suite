import { createBrowserHistory } from 'history';

import {
    WEBAUTHN_STRATEGY_ID,
    createBrowserWebauthnAuthenticator,
    createNavigatorWebauthnDeps,
    createStorageCredentialIdStorage,
    createWebauthnPlatformEncryption,
} from '@suite/platform-encryption-webauthn';
import {
    createConnectLoggerFactory,
    createHydrateReduxStore,
    createReduxStore,
    createSuiteServicesCompositionRoot,
    extraDependencies,
    rootReducer,
} from '@suite-app/app';
import { createStrategyPlatformEncryption } from '@suite-common/platform-encryption';
import TrezorConnect from '@trezor/connect';
import { asGetter } from '@trezor/dependency-injection';
import { resolveConnectPath } from '@trezor/env-utils';
import type { CreateLogger } from '@trezor/logger';
import {
    createBioAuth,
    createDb,
    createLocalBioAuthSettingsStorage,
    createPreloadStore,
    createWebauthnBioAuthVerifier,
    loadSuiteAutomationTools,
} from '@trezor/suite';
import { BridgeTransport } from '@trezor/transport-common';
import { WebUsbTransport } from '@trezor/transport-web';

import { type WebApp, createWebApp } from './createWebApp';
import { createWebDesktopApi } from './support/createWebDesktopApi';
import { getWebThpHostName } from './support/getWebThpHostName';

type SuiteWebCompositionRoot = { app: WebApp };

export const createSuiteWebCompositionRoot = (): SuiteWebCompositionRoot => {
    const history = createBrowserHistory();
    const webauthnAuthenticator = createBrowserWebauthnAuthenticator(
        createNavigatorWebauthnDeps({ window }),
    );
    const credentialIdStorage = createStorageCredentialIdStorage({ storage: window.localStorage });
    const webauthnPlatformEncryption = createWebauthnPlatformEncryption({
        webauthnAuthenticator,
        credentialIdStorage,
        now: Date.now,
    });
    const bioAuth = createBioAuth({
        verifier: createWebauthnBioAuthVerifier({
            isAvailable: webauthnAuthenticator.isAvailable,
            unlock: webauthnPlatformEncryption.unlock,
            lock: webauthnPlatformEncryption.lock,
        }),
        settingsStorage: createLocalBioAuthSettingsStorage({ storage: window.localStorage }),
        window,
        now: Date.now,
    });
    // The passkey is the app lock, so it encrypts only while the lock is on. Otherwise the data
    // stays as on the web before, rather than prompting for a passkey the user did not ask for.
    const platformEncryption = createStrategyPlatformEncryption({
        strategies: [
            {
                id: WEBAUTHN_STRATEGY_ID,
                encryption: webauthnPlatformEncryption,
                isAvailable: webauthnAuthenticator.isAvailable,
                isEnrolled: () => credentialIdStorage.getCredentialId() !== null,
                isEnabled: bioAuth.isEnabled,
            },
        ],
        legacyStrategyId: WEBAUTHN_STRATEGY_ID,
    });
    const reloadApp = () => window.location.reload();

    const getTransportsFactories = () => {
        // Pure DI: connect expects ready-made Transport instances, so the host constructs
        // them here. `id` becomes the Bridge session owner shown to the user; it mirrors
        // the web manifest's `appName` (see suite-app/app/src/createSuiteCompositionRoot.ts).
        const TRANSPORT_ID = 'Trezor Suite web';

        return {
            BridgeTransport: (createLogger?: CreateLogger) =>
                new BridgeTransport({
                    id: TRANSPORT_ID,
                    logger: createLogger?.('@trezor/transport'),
                }),
            WebUsbTransport: (createLogger?: CreateLogger) =>
                new WebUsbTransport({
                    id: TRANSPORT_ID,
                    logger: createLogger?.('@trezor/transport'),
                }),
        };
    };

    const { store, injectServicesIntoReduxExtra, reduxLoggerControl } = createReduxStore({
        reducer: rootReducer,
        extraDependencies,
        reduxLoggerStorage: window.localStorage,
    });
    if (reduxLoggerControl) {
        window.reduxLogger = reduxLoggerControl;
    }
    const db = createDb({ dispatch: store.dispatch, reloadApp });
    const suiteServices = createSuiteServicesCompositionRoot({
        db,
        desktopApi: createWebDesktopApi(),
        dispatch: store.dispatch,
        getState: store.getState,
        history,
        platformEncryption,
        createLogger: createConnectLoggerFactory({ getState: store.getState }),
        getBinFilesBaseUrl: asGetter(() => resolveConnectPath('data')),
        reloadApp,
        thpHostName: getWebThpHostName(),
        getTransportsFactories,
        getTrezorConnect: () => TrezorConnect,
    });
    const preloadStore = createPreloadStore({
        db,
        walletRecordStorage: suiteServices.walletRecordStorage,
    });
    const hydrateReduxStore = createHydrateReduxStore({
        store,
        reducer: rootReducer,
        preloadStore,
        getStatePatch: () => Promise.resolve(undefined),
    });
    const services = {
        ...suiteServices,
        store,
        hydrateReduxStore,
        reduxLoggerControl,
        webauthnAuthenticator,
        bioAuth,
    };
    // Services need the store's dispatch/getState, while Redux thunks need those services in extra.
    // Inject them after construction to break the cycle, before the app can dispatch any actions.
    injectServicesIntoReduxExtra(services);

    // A no-op unless the automation tools' gate is on.
    loadSuiteAutomationTools({
        store,
        history,
        desktopApi: suiteServices.desktopApi,
        connect: TrezorConnect,
    });

    return { app: createWebApp({ services }) };
};
