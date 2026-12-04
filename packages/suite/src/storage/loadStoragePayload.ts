import { getSupportedNetworks, registerLegacyCustomEvmNetwork } from '@suite-common/wallet-config';
import { isCustomEvmNetworkSymbol } from '@suite-common/wallet-types';

import { type Db } from './Db';

export type StoragePayloadDb = Pick<Db, 'getItemByPK' | 'getItemsExtended' | 'getItemsWithKeys'>;

export const loadStoragePayload = async (db: StoragePayloadDb) => {
    // Load state from database in parallel using Promise.all
    const [
        suiteSettings,
        devices,
        thp,
        bluetooth,
        accounts,
        walletSettings,
        tradingTrades,
        tradeApiInstallSalt,
        historicRates,
        graph,
        analytics,
        metadata,
        txs,
        phishing,
        phishingMetadata,
        messageSystem,
        backendSettings,
        sendFormDrafts,
        receive,
        formDrafts,
        coinjoinAccounts,
        coinjoinDebugSettings,
        tokenManagement,
        stellarContractTokens,
        persistentDeviceData,
        connect,
        explorer,
        bioAuth,
        firmware,
        suiteSyncSettings,
        suiteSyncOwners,
        suiteSyncQuotaManager,
        featureFeedback,
        discreetMode,
        debug,
        earnOnboarding,
        referAFriend,
    ] = await Promise.all([
        db.getItemByPK('suiteSettings', 'suite'),
        db.getItemsExtended('devices'),
        db.getItemByPK('thp', 'value'),
        db.getItemByPK('bluetooth', 'value'),
        db.getItemsExtended('accounts'),
        db.getItemByPK('walletSettings', 'wallet'),
        db.getItemsExtended('tradingTrades'),
        db.getItemByPK('tradeApiInstallSalt', 'tradeApiInstallSalt'),
        db.getItemsWithKeys('historicRates'),
        db.getItemsExtended('graph'),
        db.getItemByPK('analytics', 'suite'),
        db.getItemByPK('metadata', 'state'),
        db.getItemsExtended('txs', 'order'),
        db.getItemsWithKeys('phishing'),
        db.getItemByPK('phishingMetadata', 'phishingMetadata'),
        db.getItemByPK('messageSystem', 'suite'),
        db.getItemsWithKeys('backendSettings'),
        db.getItemsWithKeys('sendFormDrafts'),
        db.getItemsWithKeys('receive'),
        db.getItemsWithKeys('formDrafts'),
        db.getItemsExtended('coinjoinAccounts'),
        db.getItemByPK('coinjoinDebugSettings', 'debug'),
        db.getItemsWithKeys('tokenManagement'),
        db.getItemsWithKeys('stellarContractTokens'),
        db.getItemByPK('persistentDeviceData', 'persistentDeviceData'),
        db.getItemByPK('connect', 'connect'),
        db.getItemsExtended('explorer'),
        db.getItemByPK('bioAuth', 'bioAuth'),
        db.getItemByPK('firmware', 'firmware'),
        db.getItemByPK('suiteSyncSettings', 'suiteSyncSettings'),
        db.getItemsWithKeys('suiteSyncOwners'),
        db.getItemByPK('suiteSyncQuotaManager', 'suiteSyncQuotaManager'),
        db.getItemByPK('featureFeedback', 'featureFeedback'),
        db.getItemByPK('discreetMode', 'discreetMode'),
        db.getItemByPK('debug', 'debug'),
        db.getItemsWithKeys('earnOnboarding'),
        db.getItemByPK('referAFriend', 'referAFriend'),
    ]);

    // Custom networks are registered ahead of `getSupportedNetworks()` below, otherwise the
    // accounts and the enabled flag of those networks would be dropped as unsupported. The stored
    // definitions are user data, so one that fails to register is dropped rather than failing startup.
    const customEvmNetworks = (walletSettings?.customEvmNetworks ?? []).filter(definition => {
        // Inside the try, as a corrupted entry may not even be an object.
        try {
            if (!isCustomEvmNetworkSymbol(definition.symbol)) return false;

            registerLegacyCustomEvmNetwork(definition);

            return true;
        } catch (error) {
            console.warn('Custom network not restored', error);

            return false;
        }
    });

    return {
        // Hydration runs before network metadata is loaded into Redux.
        // TODO(#30572): Supply migration ordering without the legacy registry.
        supportedNetworks: getSupportedNetworks(),
        suiteSettings,
        walletSettings: walletSettings && { ...walletSettings, customEvmNetworks },
        devices,
        thp,
        bluetooth,
        accounts,
        txs,
        phishing,
        phishingMetadata,
        graph,
        tradingTrades,
        tradeApiInstallSalt,
        historicRates,
        sendFormDrafts,
        receive,
        formDrafts,
        analytics,
        metadata,
        messageSystem,
        backendSettings,
        coinjoinAccounts,
        coinjoinDebugSettings,
        tokenManagement,
        stellarContractTokens,
        persistentDeviceData,
        bioAuth,
        connect,
        explorer,
        firmware,
        suiteSyncSettings,
        suiteSyncOwners,
        suiteSyncQuotaManager,
        featureFeedback,
        discreetMode,
        debug,
        earnOnboarding,
        referAFriend,
    } as const;
};
