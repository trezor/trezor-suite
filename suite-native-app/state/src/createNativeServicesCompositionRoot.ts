import { Platform } from 'react-native';
import RNRestart from 'react-native-restart';

import * as Device from 'expo-device';

import { createBip329CompositionRoot } from '@suite-common/bip329';
import { createRequestPopupCall } from '@suite-common/connect-popup';
import { delegatedIdentityKeyCompositionRoot } from '@suite-common/delegated-identity-key';
import { createStakingCompositionRoot } from '@suite-common/earn-staking';
import {
    createStakingProductsCompositionRoot,
    stakingProviders,
} from '@suite-common/earn-staking-products';
import { notImplementedGetter } from '@suite-common/extra-dependencies';
import {
    createNetworkModuleRepository,
    createNetworksCompositionRoot,
} from '@suite-common/networks';
import { createNativePlatformEncryption } from '@suite-common/platform-encryption-native';
import { createQueryClient } from '@suite-common/react-query';
import { createReferAFriendCompositionRoot } from '@suite-common/refer-a-friend';
import { createSignVerifyReporter } from '@suite-common/sign-verify';
import { createMigrateSuiteSyncLabelsForRbfTransactionCompositionRoot } from '@suite-common/suite-rbf-labels-migrations';
import { selectAllLabelsForAccount, selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import { tradeApi } from '@suite-common/trading';
import { analytics } from '@suite-native/analytics';
import {
    type BluetoothFeedbackDeps,
    createBluetoothCompositionRoot,
} from '@suite-native/bluetooth';
import {
    rerunFwAuthenticityChecksThunk,
    selectShouldRetryFirmwareRevisionCheckError,
} from '@suite-native/device';
import { selectTokenDefinitionsEnabledNetworks } from '@suite-native/discovery';
import { selectSupportedLanguageLocale } from '@suite-native/intl';
import { createNativeReadDevicePresenceSignals } from '@suite-native/regions';
import { reportSecurityCheck } from '@suite-native/sentry';
import type { EnsureEncryptionKeyDep, MMKVStorageDep } from '@suite-native/storage';
import { selectTradedAccountKeys, selectTradingEnvironment } from '@suite-native/trading-shared';
import {
    createGetSignVerify,
    createSuiteNativeNetworkModuleRepository,
} from '@suite-native-app/networks';
import { createSuiteSyncNativeCompositionRoot } from '@suite-native-app/suite-sync';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type ConnectSettings, type GetTrezorConnectPrivilegedDep, initLog } from '@trezor/connect';
import { asGetter, toGetter } from '@trezor/dependency-injection';
import { resolveConnectPath } from '@trezor/env-utils';
import { createBitcoinSuiteNativeNetworkModule } from '@trezor/network-bitcoin-suite-native';
import { createCardanoSuiteNativeNetworkModule } from '@trezor/network-cardano-suite-native';
import { createEthereumSuiteNativeNetworkModule } from '@trezor/network-ethereum-suite-native';
import type { SuiteNativeNetworkModule } from '@trezor/network-module-suite-native-types';
import { createRippleSuiteNativeNetworkModule } from '@trezor/network-ripple-suite-native';
import { createSolanaSuiteNativeNetworkModule } from '@trezor/network-solana-suite-native';
import { createStellarSuiteNativeNetworkModule } from '@trezor/network-stellar-suite-native';
import { createTronSuiteNativeNetworkModule } from '@trezor/network-tron-suite-native';
import { BridgeTransport } from '@trezor/transport-common';
import {
    NativeBluetoothTransport,
    createBluetoothManager,
} from '@trezor/transport-native-bluetooth';
import { NativeUsbTransport } from '@trezor/transport-native-usb';

import { type NativeServices } from './NativeServices';
import { createNativeStakingDeviceAccess } from './createNativeStakingDeviceAccess';
import { type NativeReduxStore } from './createReduxStore';

const deviceType = Device.isDevice ? 'device' : 'emulator';

type NativeTransport = 'BridgeTransport' | 'NativeUsbTransport' | 'NativeBluetoothTransport';

const transportsPerDeviceType = {
    device: Platform.select<NativeTransport[]>({
        ios: ['NativeBluetoothTransport'],
        android: ['NativeUsbTransport', 'NativeBluetoothTransport'],
        default: ['BridgeTransport'],
    }),
    emulator: ['BridgeTransport'] satisfies NativeTransport[],
};

const transports = transportsPerDeviceType[deviceType];

type NativeAppDeps = Pick<NativeReduxStore, 'getState' | 'dispatch' | 'subscribe'> &
    EnsureEncryptionKeyDep &
    MMKVStorageDep &
    GetTrezorConnectPrivilegedDep &
    BluetoothFeedbackDeps;

export const createNativeServicesCompositionRoot = (deps: NativeAppDeps): NativeServices => {
    const platformEncryption = createNativePlatformEncryption({
        ensureEncryptionKey: deps.ensureEncryptionKey,
    });
    const { ensureDelegatedIdentityKey } = delegatedIdentityKeyCompositionRoot({
        dispatch: deps.dispatch,
        getState: deps.getState,
        platformEncryption,
        getTrezorConnect: deps.getTrezorConnect,
    });

    const suiteSync = createSuiteSyncNativeCompositionRoot({
        dispatch: deps.dispatch,
        getState: deps.getState,
        platformEncryption,
        getTrezorConnect: deps.getTrezorConnect,
        ensureDelegatedIdentityKey,
        analytics,
        fetch: globalThis.fetch.bind(globalThis),
    });

    const { bip329 } = createBip329CompositionRoot({
        getIsSuiteSyncEnabled: toGetter(deps.getState, selectIsSuiteSyncEnabled),
        // Legacy metadata labeling is not used on native — suite-sync is the only path.
        getLegacyAccountLabels: () => ({ outputLabels: {}, addressLabels: {} }),
        getAllLabelsForAccount: toGetter(deps.getState, selectAllLabelsForAccount),
        updateAddressLabel: suiteSync.labeling.updateAddressLabel,
        updateOutputLabel: suiteSync.labeling.updateOutputLabel,
    });
    const referAFriend = createReferAFriendCompositionRoot({
        dispatch: deps.dispatch,
        getState: deps.getState,
        getIsTorEnabled: () => false, // Tor is not available on mobile.
        platformEncryption,
        getTrezorConnect: deps.getTrezorConnect,
        fetch: globalThis.fetch.bind(globalThis),
    });
    const networkModuleDeps = {
        getTrezorConnect: deps.getTrezorConnect,
        getTrezorBlockchain: () => TrezorBlockchain,
        signVerifyReporter: createSignVerifyReporter({ analytics, dispatch: deps.dispatch }),
    };
    const suiteNativeNetworkModules: SuiteNativeNetworkModule[] = [
        createBitcoinSuiteNativeNetworkModule(networkModuleDeps),
        createEthereumSuiteNativeNetworkModule(networkModuleDeps),
        createRippleSuiteNativeNetworkModule(),
        createCardanoSuiteNativeNetworkModule(networkModuleDeps),
        createSolanaSuiteNativeNetworkModule(),
        createStellarSuiteNativeNetworkModule(),
        createTronSuiteNativeNetworkModule(),
    ];
    const networkModuleRepository = createNetworkModuleRepository({
        networkModules: suiteNativeNetworkModules.map(networkModule => networkModule.getCommon()),
    });
    const suiteNativeNetworkModuleRepository = createSuiteNativeNetworkModuleRepository({
        suiteNativeNetworkModules,
    });
    const networks = createNetworksCompositionRoot({
        networkModuleRepository,
        dispatch: deps.dispatch,
    });

    const queryClient = createQueryClient({ shouldRefetchOnEvents: false });

    const staking = createStakingCompositionRoot({
        platform: 'mobile',
        adapters: createStakingProductsCompositionRoot({ queryClient }),
        providers: stakingProviders,
        deviceAccess: createNativeStakingDeviceAccess({
            getTrezorConnect: deps.getTrezorConnect,
        }),
        dispatch: deps.dispatch,
    });

    tradeApi.setServerEnvironmentGetter(toGetter(deps.getState, selectTradingEnvironment));

    const createLogger: ConnectSettings['createLogger'] = (prefix: string) =>
        initLog(prefix, false);

    const logger = createLogger('native-transport');
    const bluetoothManager = createBluetoothManager();
    const bluetooth = createBluetoothCompositionRoot({
        bluetoothManager,
        analytics,
        dispatch: deps.dispatch,
        getState: deps.getState,
        subscribe: deps.subscribe,
        getTrezorConnect: deps.getTrezorConnect,
        showAlert: deps.showAlert,
        hideAlert: deps.hideAlert,
        showToast: deps.showToast,
    });

    return {
        ...bluetooth,
        networks,
        getSignVerify: createGetSignVerify({ suiteNativeNetworkModuleRepository }),
        staking,
        queryClient,
        suiteSync,
        bip329,
        ensureDelegatedIdentityKey,
        platformEncryption,
        readDevicePresenceSignals: createNativeReadDevicePresenceSignals(),
        referAFriend,
        analytics,
        getMMKVStorage: () => deps.mmkvStorage.getMMKV(),
        reportSecurityCheck,
        reloadApp: RNRestart.restart,
        saveAs: (data, fileName) =>
            console.warn(
                `Save data: ${data} into file: ${fileName}. Implementation on phone not ready.`,
            ),
        connectInitSettings: {
            debug: false,
            manifest: {
                email: 'info@trezor.io',
                appName: 'Trezor Suite',
                appUrl: '@trezor/suite',
            },
        },
        connectInitDeviceEventHooks: {},
        connectInitUIEventHooks: {},
        createLogger,
        // Native constructs its per-device-type transports directly (single platform, no
        // web/desktop split) and returns the enabled ones as ready-made instances.
        createTransports: () =>
            (transports ?? []).map(name => {
                switch (name) {
                    case 'BridgeTransport':
                        return new BridgeTransport({ port: 21328, id: 'bridge', logger });
                    case 'NativeUsbTransport':
                        return new NativeUsbTransport({ id: 'native-usb', logger });
                    case 'NativeBluetoothTransport':
                        return new NativeBluetoothTransport({
                            id: 'native-bluetooth',
                            logger,
                            bluetoothManager,
                        });
                }
            }),
        getLanguage: toGetter(deps.getState, selectSupportedLanguageLocale),
        getTokenDefinitionsEnabledNetworks: toGetter(
            deps.getState,
            selectTokenDefinitionsEnabledNetworks,
        ),
        getDebugSettings: toGetter(deps.getState, () => ({ transports })),
        getTradedAccountKeys: toGetter(deps.getState, selectTradedAccountKeys),
        getThpSettings: toGetter(deps.getState, state => ({
            // On iOS 16 and newer, deviceName is set to "iPhone" without the correct entitlement.
            hostName: (Platform.OS === 'ios' ? Device.modelName : Device.deviceName) ?? undefined,
            pairingMethods: ['CodeEntry', 'NFC'],
            knownCredentials: state.thp?.credentials,
        })),
        getAllowPrerelease: toGetter(deps.getState, () => false),
        shouldRetryFirmwareRevisionCheckError: toGetter(
            deps.getState,
            selectShouldRetryFirmwareRevisionCheckError,
        ),
        rerunFwAuthenticityChecksCall: () => {
            deps.dispatch(rerunFwAuthenticityChecksThunk());
        },
        requestPopupCall: createRequestPopupCall({
            dispatch: deps.dispatch,
            getState: deps.getState,
            // The popup screen can be left with nothing said to the call it shows.
            shouldReplacePendingCalls: true,
        }),
        getBinFilesBaseUrl: asGetter(() => resolveConnectPath('data')),

        // Not implemented. We assume those are NEVER called on Native.
        getIsWindowVisible: notImplementedGetter('getIsWindowVisible', true),
        migrateSuiteSyncLabelsForRbfTransaction:
            createMigrateSuiteSyncLabelsForRbfTransactionCompositionRoot({
                dispatch: deps.dispatch,
                getState: deps.getState,
                updateOutputLabel: suiteSync.labeling.updateOutputLabel,
            }),
    };
};
