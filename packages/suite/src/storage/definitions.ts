import { type FieldValues } from 'react-hook-form';

import type { DBSchema } from 'idb';

import { type DesktopBluetoothDevice } from '@suite/bluetooth';
import { type CoinjoinAccount, type CoinjoinDebugSettings } from '@suite/coinjoin';
import { type DebugState } from '@suite/debug';
import type { FlagsState } from '@suite/flags';
import type { SuiteSettingsState } from '@suite/settings';
import { type DesktopSuiteSyncState } from '@suite/suite-sync';
import { type AnalyticsState } from '@suite-common/analytics-redux';
import { type AppRememberedPermission } from '@suite-common/connect-popup/src/connectPopupTypes';
import type { DiscreetModeState } from '@suite-common/discreet-mode';
import { type FeatureFeedbackState } from '@suite-common/feedback';
import type { MessageState } from '@suite-common/message-system';
import type { MetadataState } from '@suite-common/metadata-types';
import { type EncryptedHex } from '@suite-common/platform-encryption';
import type { ReceiveAccountState } from '@suite-common/receive';
import type { ReferAFriendState } from '@suite-common/refer-a-friend';
import type { SuiteSyncQuotaManagerState } from '@suite-common/suite-sync-quota-manager';
import { type SuiteSyncOwnerSerialized } from '@suite-common/suite-sync-storage';
import type {
    DeviceWithEmptyPath,
    MessageSystem,
    PersistentDeviceData,
    ThpSuiteCredentials,
} from '@suite-common/suite-types';
import { type SimpleTokenStructure } from '@suite-common/token-definitions';
import type { TradingTransaction } from '@suite-common/trading';
import { type Explorer, type NetworkSymbol } from '@suite-common/wallet-config';
import { type PhishingState } from '@suite-common/wallet-core';
import type {
    Account,
    AccountKey,
    BackendSettings,
    EarnOpportunityKey,
    FormState,
    RatesByTimestamps,
    WalletAccountTransaction,
    WalletSettings,
} from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';
import { type FirmwareChannel } from '@trezor/connect-common/src/types/firmware';

import type { BioAuthState } from '#src/reducers/bioAuth/bioAuthReducer';
import type { EvmSettings } from '#src/reducers/suite/evmSettings';

import { type EncryptedWalletRecord } from './encryptedWalletRecords';
import { type GraphData } from '../types/wallet/graph';

export interface DBWalletAccountTransaction {
    tx: WalletAccountTransaction;
    order: number;
}

/**
 * IDB Schema definition used in Suite Web & Desktop.
 *
 * Note that some stores are singletons – only one specific `key` is expected to hold the entire serialized payload,
 * those must have `key` typed as a constant string, to ensure consistency in `preloadStore`, migrations, etc.
 * Meanwhile, some stores contain a collection of keys, those have `key` as a broader type.
 *
 * Note that this is the latest schema, but actual app IDB may carry outdated values not removed in migrations.
 */
export interface SuiteDBSchema extends DBSchema {
    bioAuth: {
        key: 'bioAuth';
        value: Pick<BioAuthState, 'bioAuthEnabled'>;
    };
    phishing: {
        key: AccountKey;
        value: string[];
    };
    phishingMetadata: {
        key: 'phishingMetadata';
        value: PhishingState;
    };
    txs: {
        key: string;
        value: DBWalletAccountTransaction;
        indexes: {
            accountKey: string[]; // descriptor, symbol, deviceState
            txid: WalletAccountTransaction['txid'];
            deviceState: string;
            order: number;
            blockTime: number; // TODO: blockTime can be undefined
        };
    };
    explorer: {
        key: NetworkSymbol;
        value: { symbol: NetworkSymbol; explorer: Explorer };
    };
    sendFormDrafts: {
        key: AccountKey;
        value: FormState;
    };
    earnOnboarding: {
        key: AccountKey;
        value: EarnOpportunityKey[];
    };
    receive: {
        key: AccountKey;
        value: ReceiveAccountState;
    };
    suiteSettings: {
        key: 'suite';
        value: {
            settings: SuiteSettingsState;
            flags: FlagsState;
            evmSettings: EvmSettings;
            seenDisconnectNotificationForDeviceIds: string[];
        };
    };
    historicRates: {
        key: string;
        value: RatesByTimestamps;
    };
    walletSettings: {
        key: 'wallet';
        value: WalletSettings;
    };
    backendSettings: {
        key: NetworkSymbol;
        value: BackendSettings;
    };
    devices: {
        key: string;
        value: DeviceWithEmptyPath;
    };
    thp: {
        key: 'value';
        value: {
            credentials: ThpSuiteCredentials[];
        };
    };
    bluetooth: {
        key: 'value';
        value: {
            knownDevices: DesktopBluetoothDevice[];
        };
    };
    accounts: {
        key: string[];
        value: Account;
        indexes: {
            deviceState: string;
        };
    };
    encryptedDevices: {
        key: string;
        value: EncryptedWalletRecord;
    };
    encryptedAccounts: {
        key: string;
        value: EncryptedWalletRecord;
        indexes: {
            deviceState: string;
        };
    };
    tokenManagement: {
        key: string;
        value: SimpleTokenStructure;
    };
    stellarContractTokens: {
        key: string; // accountKey
        value: string[]; // Soroban contract ids the user added
    };
    coinjoinAccounts: {
        key: string; // accountKey
        value: CoinjoinAccount;
    };
    coinjoinDebugSettings: {
        key: 'debug';
        value: CoinjoinDebugSettings;
    };
    analytics: {
        key: 'suite';
        value: AnalyticsState;
    };
    graph: {
        key: string[]; // descriptor, symbol, deviceState, interval
        value: GraphData;
        indexes: {
            accountKey: string[]; // descriptor, symbol, deviceState
            deviceState: string;
        };
    };
    tradingTrades: {
        key: string;
        value: TradingTransaction;
    };
    tradeApiInstallSalt: {
        key: 'tradeApiInstallSalt';
        value: string;
    };
    metadata: {
        key: 'state';
        value: MetadataState;
    };
    suiteSyncSettings: {
        key: 'suiteSyncSettings';
        value: DesktopSuiteSyncState['settings'] &
            Pick<DesktopSuiteSyncState, 'isUnsupportedDeviceBannerDismissed'>;
    };
    suiteSyncOwners: {
        key: StaticSessionId;
        value: EncryptedHex<SuiteSyncOwnerSerialized>;
    };
    suiteSyncQuotaManager: {
        key: 'suiteSyncQuotaManager';
        value: SuiteSyncQuotaManagerState;
    };
    referAFriend: {
        key: 'referAFriend';
        value: Pick<ReferAFriendState, 'settings' | 'wallets'>;
    };
    messageSystem: {
        key: 'suite';
        value: {
            currentSequence: number;
            config: MessageSystem | null;
            dismissedMessages: {
                [key: string]: MessageState;
            };
        };
    };
    formDrafts: {
        key: string;
        value: FieldValues;
    };
    firmware: {
        key: 'firmware';
        value: {
            firmwareChannel: FirmwareChannel;
        };
    };
    persistentDeviceData: {
        key: 'persistentDeviceData';
        value: PersistentDeviceData[];
    };
    connect: {
        key: 'connect';
        value: {
            permissions: AppRememberedPermission[];
        };
    };
    featureFeedback: {
        key: 'featureFeedback';
        value: FeatureFeedbackState;
    };
    discreetMode: {
        key: 'discreetMode';
        value: DiscreetModeState;
    };
    debug: {
        key: 'debug';
        value: DebugState;
    };
}
