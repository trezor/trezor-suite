import {
    type MultichainAccountPreferences,
    type SuiteSettingsRootState,
    selectMultichainAccountPreferences,
} from '@suite/settings';
import { type DeviceRootState, selectDeviceStaticSessionId } from '@suite-common/device';
import { type MessageSystemRootState } from '@suite-common/message-system';
import {
    type SuiteSyncDataRootState,
    type WithSuiteSyncAndDeviceState,
    selectSuiteSyncInteraction,
    selectSuiteSyncMultichainAccounts,
} from '@suite-common/suite-sync';
import { type SuiteSyncMultichainAccount } from '@suite-common/suite-sync-storage';
import { parseStaticSessionId } from '@trezor/device-utils';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { getMultichainAccountId } from './multichainAccountUtils';

export type MultichainAccountPreferencesRootState = SuiteSettingsRootState &
    DeviceRootState &
    SuiteSyncDataRootState &
    WithSuiteSyncAndDeviceState &
    MessageSystemRootState;

const createMemoizedSelector =
    createWeakMapSelector.withTypes<MultichainAccountPreferencesRootState>();

/** Suite Sync is on for the wallet on screen and nothing stands in the way of using it. */
export const selectIsMultichainAccountSyncReady = (
    state: MultichainAccountPreferencesRootState,
) => {
    const deviceState = selectDeviceStaticSessionId(state);

    return deviceState !== null && selectSuiteSyncInteraction(state, deviceState) === null;
};

const selectSyncedMultichainAccounts = (state: MultichainAccountPreferencesRootState) => {
    const deviceState = selectDeviceStaticSessionId(state);

    return selectSuiteSyncMultichainAccounts(
        state,
        deviceState === null ? null : parseStaticSessionId(deviceState).walletDescriptor,
    );
};

type ToPreferencesParams = {
    synced: SuiteSyncMultichainAccount;
    deviceState: string;
};

const toPreferences = ({
    synced,
    deviceState,
}: ToPreferencesParams): MultichainAccountPreferences => ({
    deviceState,
    index: synced.accountIndex,
    name: synced.name ?? undefined,
    icon: synced.icon ?? undefined,
    colour: synced.colour ?? undefined,
    isArchived: synced.isArchived,
    isCreatedByUser: synced.isCreatedByUser,
    addedNetworkSymbols: synced.addedNetworkSymbols,
    hiddenNetworkSymbols: synced.hiddenNetworkSymbols,
    disabledAccountTypes: synced.disabledAccountTypes,
});

/**
 * What the user chose for each multi-chain account. With Suite Sync on for the wallet, the synced
 * record wins, unless the local copy was changed while sync could not be written to. With it off,
 * only the local copy is read, so accounts set up before sync was turned on stay as they are.
 */
export const selectEffectiveMultichainAccountPreferences = createMemoizedSelector(
    [
        selectMultichainAccountPreferences,
        selectSyncedMultichainAccounts,
        selectIsMultichainAccountSyncReady,
        selectDeviceStaticSessionId,
    ],
    (local, synced, isSyncReady, deviceState): Record<string, MultichainAccountPreferences> => {
        if (!isSyncReady || deviceState === null) {
            return local ?? {};
        }

        const merged = { ...local };

        synced.forEach(syncedAccount => {
            const id = getMultichainAccountId(deviceState, syncedAccount.accountIndex);

            if (merged[id]?.isPendingSync !== true) {
                merged[id] = toPreferences({ synced: syncedAccount, deviceState });
            }
        });

        return merged;
    },
);

/**
 * Local records Suite Sync has not got yet: changed while it could not be written to, or made
 * before it was turned on.
 */
export const selectMultichainAccountsToUpload = createMemoizedSelector(
    [
        selectMultichainAccountPreferences,
        selectSyncedMultichainAccounts,
        selectIsMultichainAccountSyncReady,
        selectDeviceStaticSessionId,
    ],
    (local, synced, isSyncReady, deviceState): MultichainAccountPreferences[] => {
        if (!isSyncReady || deviceState === null) {
            return [];
        }

        const syncedIndexes = new Set(synced.map(({ accountIndex }) => accountIndex));

        return Object.values(local ?? {}).filter(
            preferences =>
                preferences.deviceState === deviceState &&
                // A record marked as uploaded is not sent again while the synced copy is on its way.
                (preferences.isPendingSync === true ||
                    (preferences.isPendingSync === undefined &&
                        !syncedIndexes.has(preferences.index))),
        );
    },
);
