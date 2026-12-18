import { Alert } from 'react-native';
import { createMMKV, deleteMMKV } from 'react-native-mmkv';

import * as SplashScreen from 'expo-splash-screen';

import { getSupportedNetworks } from '@suite-common/wallet-config';
import { launchArguments } from '@suite-native/config';
import { captureSentryMessage } from '@suite-native/sentry';
import {
    createClearStorage,
    createEnsureEncryptionKey,
    createMMKVStorage,
    unecryptedJotaiStorage,
} from '@suite-native/storage';
import {
    type PreloadedState,
    createHydrateReduxStore,
    createNativeServicesCompositionRoot,
    createReduxStore,
    createStorePersistor,
    extraDependencies,
    prepareRootReducers,
} from '@suite-native-app/state';
import TrezorConnect from '@trezor/connect';

import { createAlertStorageLoadFailure } from './createAlertStorageLoadFailure';
import { type NativeApp, createNativeApp } from './createNativeApp';

type SuiteNativeCompositionRoot = {
    app: NativeApp;
};

export const createSuiteNativeCompositionRoot = (
    // Detox passes a serialized value, but react-native-launch-arguments parses it into an object.
    preloadedState = launchArguments.preloadedState as PreloadedState,
): SuiteNativeCompositionRoot => {
    const ensureEncryptionKey = createEnsureEncryptionKey();
    const mmkvStorage = createMMKVStorage({ ensureEncryptionKey, createMMKV });
    const clearStorage = createClearStorage({
        deleteMMKV,
        unencryptedStorage: unecryptedJotaiStorage,
        reportClearStorage: () => {
            captureSentryMessage('User triggered Clear App Storage action.', 'error');
        },
    });
    const { store, injectServicesIntoReduxExtra } = createReduxStore({
        // Passing runtime dependencies into reducer setup is an anti-pattern: reducers should
        // remain pure and receive runtime data through action payloads, not services or extra.
        // This is a temporary workaround for redux-persist coupling storage and the network
        // whitelist to reducer construction, not a pattern to follow for other reducers.
        // See https://github.com/trezor/trezor-suite/issues/32215.
        // Network metadata is loaded after hydration, so it cannot supply this whitelist yet.
        reducer: prepareRootReducers({ mmkvStorage, getSupportedNetworks }),
        extraDependencies,
        preloadedState,
    });
    const nativeServices = createNativeServicesCompositionRoot({
        dispatch: store.dispatch,
        getState: store.getState,
        clearStorage,
        ensureEncryptionKey,
        mmkvStorage,
        getTrezorConnect: () => TrezorConnect,
    });
    const storePersistor = createStorePersistor({ store });
    const hydrateReduxStore = createHydrateReduxStore({ storePersistor });
    const services = {
        ...nativeServices,
        store,
        storePersistor,
        hydrateReduxStore,
    };

    // Services need the store's dispatch/getState, while Redux thunks need those services in extra.
    // Inject them after construction to break the cycle, before the app starts persistence.
    injectServicesIntoReduxExtra(services);

    const alertStorageLoadFailure = createAlertStorageLoadFailure({
        clearStorage,
        reloadApp: services.reloadApp,
        hideSplashScreen: () => SplashScreen.hideAsync(),
        showAlert: (...args) => Alert.alert(...args),
    });

    return { app: createNativeApp({ services, alertStorageLoadFailure }) };
};
