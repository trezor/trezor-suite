import { Platform } from 'react-native';
import RNRestart from 'react-native-restart';

import * as Device from 'expo-device';

import { createBip329CompositionRoot } from '@suite-common/bip329';
import { createRequestPopupCall } from '@suite-common/connect-popup';
import { delegatedIdentityKeyCompositionRoot } from '@suite-common/delegated-identity-key';
import {
    selectStandardWalletByDeviceId,
    selectStandardWalletDescriptorByDeviceId,
} from '@suite-common/device';
import { createStakingCompositionRoot } from '@suite-common/earn-staking';
import {
    createStakingProductsCompositionRoot,
    stakingProviders,
} from '@suite-common/earn-staking-products';
import { notImplementedGetter } from '@suite-common/extra-dependencies';
import { createNativePlatformEncryption } from '@suite-common/platform-encryption-native';
import { createQueryClient } from '@suite-common/react-query';
import {
    createReferAFriendCompositionRoot,
    selectDoesReferralRecordExistForWalletDescriptor,
    selectEncryptedReferralKeyByWalletDescriptor,
    selectReferAFriendApiUrl,
} from '@suite-common/refer-a-friend';
import { createTaggedSentryReporter } from '@suite-common/sentry';
import { createMigrateSuiteSyncLabelsForRbfTransactionCompositionRoot } from '@suite-common/suite-rbf-labels-migrations';
import { selectAllLabelsForAccount, selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import { tradeApi } from '@suite-common/trading';
import { selectBlockchainUrlBySymbol } from '@suite-common/wallet-core';
import { analytics } from '@suite-native/analytics';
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
import { createSuiteNativeNetworksCompositionRoot } from '@suite-native-app/networks';
import { createSuiteSyncNativeCompositionRoot } from '@suite-native-app/suite-sync';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type ConnectSettings, type GetTrezorConnectPrivilegedDep, initLog } from '@trezor/connect';
import { asGetter, toGetter } from '@trezor/dependency-injection';
import { BridgeTransport } from '@trezor/transport-common';
import { NativeBluetoothTransport } from '@trezor/transport-native-bluetooth';
import { NativeUsbTransport } from '@trezor/transport-native-usb';
import { DATA_URL } from '@trezor/urls';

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

type NativeAppDeps = Pick<NativeReduxStore, 'getState' | 'dispatch'> &
    EnsureEncryptionKeyDep &
    MMKVStorageDep &
    GetTrezorConnectPrivilegedDep;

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
        analytics,
        dispatch: deps.dispatch,
        getReferAFriendApiUrl: toGetter(
            deps.getState,
            state => selectReferAFriendApiUrl(state, false), // Tor is not available on mobile.
        ),
        getEncryptedReferralKey: toGetter(
            deps.getState,
            selectEncryptedReferralKeyByWalletDescriptor,
        ),
        hasReferralLink: toGetter(deps.getState, selectDoesReferralRecordExistForWalletDescriptor),
        getStandardWalletByDeviceId: toGetter(deps.getState, selectStandardWalletByDeviceId),
        getStandardWalletDescriptorByDeviceId: toGetter(
            deps.getState,
            selectStandardWalletDescriptorByDeviceId,
        ),
        platformEncryption,
        getTrezorConnect: deps.getTrezorConnect,
        fetch: globalThis.fetch.bind(globalThis),
    });
    const { networks, getCoinControlPicker, getSignVerify, hasCoinControl } =
        createSuiteNativeNetworksCompositionRoot({
            dispatch: deps.dispatch,
            getState: deps.getState,
            getTrezorConnect: deps.getTrezorConnect,
            analytics,
        });

    const queryClient = createQueryClient({ shouldRefetchOnEvents: false });

    const staking = createStakingCompositionRoot({
        platform: 'mobile',
        adapters: createStakingProductsCompositionRoot({
            queryClient,
            getTrezorConnect: deps.getTrezorConnect,
            getTrezorBlockchain: () => TrezorBlockchain,
            getBlockchainUrl: toGetter(deps.getState, selectBlockchainUrlBySymbol),
            platform: 'mobile',
            errorReporter: createTaggedSentryReporter(),
        }),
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

    return {
        networks,
        getCoinControlPicker,
        getSignVerify,
        hasCoinControl,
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
                        return new NativeBluetoothTransport({ id: 'native-bluetooth', logger });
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
        getBinFilesBaseUrl: asGetter(() => DATA_URL),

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
