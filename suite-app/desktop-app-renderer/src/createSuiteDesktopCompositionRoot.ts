import { createMemoryHistory } from 'history';

import { WEBAUTHN_FRAME_ORIGIN } from '@suite/desktop-app-api';
import { createElectronDesktopApi } from '@suite/desktop-app-api-electron';
import {
    SAFE_STORAGE_STRATEGY_ID,
    createDesktopWebauthnAuthenticator,
    createElectronPlatformEncryption,
} from '@suite/platform-encryption-electron';
import {
    WEBAUTHN_STRATEGY_ID,
    createFrameWebauthnAuthenticator,
    createIframeWebauthnDeps,
    createStorageCredentialIdStorage,
    createWebauthnPlatformEncryption,
} from '@suite/platform-encryption-webauthn';
import {
    createHydrateReduxStore,
    createReduxStore,
    createSuiteServicesCompositionRoot,
    extraDependencies,
    rootReducer,
} from '@suite-app/app';
import { createStrategyPlatformEncryption } from '@suite-common/platform-encryption';
import TrezorConnect from '@trezor/connect-electron';
import { toGetter } from '@trezor/dependency-injection';
import {
    createBioAuth,
    createDb,
    createDesktopApiBioAuthSettingsStorage,
    createDesktopApiBioAuthVerifier,
    createPreloadStore,
    loadSuiteAutomationTools,
} from '@trezor/suite';

import { type DesktopApp, createDesktopApp } from './createDesktopApp';

type SuiteDesktopCompositionRoot = { app: DesktopApp };

export const createSuiteDesktopCompositionRoot = (): SuiteDesktopCompositionRoot => {
    const desktopApi = createElectronDesktopApi();
    const history = createMemoryHistory();
    const webauthnAuthenticator = createDesktopWebauthnAuthenticator({
        desktopApi,
        frameWebauthnAuthenticator: createFrameWebauthnAuthenticator(
            createIframeWebauthnDeps({
                frameOrigin: WEBAUTHN_FRAME_ORIGIN,
                activateFrame: desktopApi.webauthnActivateFrame,
            }),
        ),
    });
    const credentialIdStorage = createStorageCredentialIdStorage({ storage: window.localStorage });
    const bioAuth = createBioAuth({
        verifier: createDesktopApiBioAuthVerifier({ desktopApi }),
        settingsStorage: createDesktopApiBioAuthSettingsStorage({ desktopApi }),
        window,
        now: Date.now,
    });
    const platformEncryption = createStrategyPlatformEncryption({
        strategies: [
            {
                id: WEBAUTHN_STRATEGY_ID,
                encryption: createWebauthnPlatformEncryption({
                    webauthnAuthenticator,
                    credentialIdStorage,
                    now: Date.now,
                }),
                isAvailable: webauthnAuthenticator.isAvailable,
                isEnrolled: () => credentialIdStorage.getCredentialId() !== null,
                // The passkey encrypts only once the user turned the app lock on, otherwise the
                // keychain does without any prompt.
                isEnabled: bioAuth.isEnabled,
            },
            {
                id: SAFE_STORAGE_STRATEGY_ID,
                encryption: createElectronPlatformEncryption({ desktopApi }),
                isAvailable: desktopApi.safeStoreIsAvailable,
            },
        ],
        legacyStrategyId: SAFE_STORAGE_STRATEGY_ID,
    });
    const reloadApp = desktopApi.appRestart;

    // The desktop renderer can't construct node-only transports (`usb`/`dgram`), so each factory
    // yields the identifier string; the main process (`@suite-app/desktop-app-main`'s
    // trezor-connect.ts) maps it to a real Transport instance below the IPC boundary. This also
    // keeps `@trezor/transport` out of the renderer bundle.
    const getTransportsFactories = () => ({
        BridgeTransport: () => 'BridgeTransport' as const,
        NodeUsbTransport: () => 'NodeUsbTransport' as const,
        UdpTransport: () => 'UdpTransport' as const,
    });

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
        desktopApi,
        dispatch: store.dispatch,
        getState: store.getState,
        history,
        platformEncryption,
        createLogger: undefined,
        getBinFilesBaseUrl: toGetter(store.getState, state => state.desktop?.paths?.binDir),
        reloadApp,
        thpHostName: undefined,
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
        getStatePatch: async () => (await desktopApi.handshake()).statePatch,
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

    return { app: createDesktopApp({ desktopApi, services }) };
};
