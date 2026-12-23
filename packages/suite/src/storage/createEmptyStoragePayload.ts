import { getSupportedNetworks } from '@suite-common/wallet-config';

import { type StorageLoadPayload } from './StorageLoadPayload';
import { type StoredTransactions } from './readStoredTransactions';

/**
 * Everything read from an empty database; the shared types keep both in sync.
 */
export const createEmptyStoragePayload = (): StorageLoadPayload & StoredTransactions => ({
    supportedNetworks: getSupportedNetworks(),
    suiteSettings: undefined,
    walletSettings: undefined,
    devices: [],
    thp: undefined,
    bluetooth: undefined,
    accounts: [],
    phishingMetadata: undefined,
    graph: [],
    tradingTrades: [],
    tradeApiInstallSalt: undefined,
    historicRates: [],
    sendFormDrafts: [],
    receive: [],
    formDrafts: [],
    analytics: undefined,
    metadata: undefined,
    messageSystem: undefined,
    backendSettings: [],
    coinjoinAccounts: [],
    coinjoinDebugSettings: undefined,
    tokenManagement: [],
    stellarContractTokens: [],
    persistentDeviceData: undefined,
    bioAuth: undefined,
    connect: undefined,
    explorer: [],
    firmware: undefined,
    suiteSyncSettings: undefined,
    suiteSyncOwners: [],
    suiteSyncQuotaManager: undefined,
    featureFeedback: undefined,
    discreetMode: undefined,
    debug: undefined,
    earnOnboarding: [],
    referAFriend: undefined,
    txs: [],
    phishing: [],
});
