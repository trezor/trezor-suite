import { type MultichainAccountPreferences, suiteSettingsActions } from '@suite/settings';
import { suiteSyncErrorHandler } from '@suite/suite-sync';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { type SuiteSyncDep } from '@suite-common/suite-sync-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import {
    type MultichainAccountPreferencesRootState,
    selectEffectiveMultichainAccountPreferences,
    selectIsMultichainAccountSyncReady,
} from './multichainAccountPreferences';
import {
    type MultichainAccountsRootState,
    selectNextMultichainAccountIndex,
} from './multichainAccountSelectors';
import { type MultichainAccountIcon, type MultichainAccountId } from './multichainAccountTypes';
import { getMultichainAccountId } from './multichainAccountUtils';

const ACTION_PREFIX = '@suite/north-star/multichain-accounts';

type SaveMultichainAccountThunkState = MultichainAccountPreferencesRootState;

type SaveMultichainAccountThunkDeps = WithServices<SuiteSyncDep>;

type SaveMultichainAccountParams = {
    preferences: MultichainAccountPreferences;
};

/**
 * Saves what the user chose for an account. With Suite Sync on for the wallet it is written there
 * first, so the choice follows the wallet to other computers; the local copy is kept either way,
 * so turning sync off loses nothing. Returns whether the choice was saved.
 */
export const saveMultichainAccountThunk = createThunk<
    boolean,
    SaveMultichainAccountParams,
    { state: SaveMultichainAccountThunkState; extra: SaveMultichainAccountThunkDeps }
>(`${ACTION_PREFIX}/save`, async ({ preferences }, { dispatch, getState, extra }) => {
    const deviceState = selectDeviceStaticSessionId(getState());

    if (deviceState === null) {
        return false;
    }

    const id = getMultichainAccountId(deviceState, preferences.index);
    const saveLocally = (isPendingSync: boolean) =>
        dispatch(
            suiteSettingsActions.updateMultichainAccount({
                id,
                preferences: { ...preferences, deviceState, isPendingSync },
            }),
        );

    if (!selectIsMultichainAccountSyncReady(getState())) {
        // Kept here until Suite Sync can be written to; it is uploaded then.
        saveLocally(true);

        return true;
    }

    const result = await extra.services.suiteSync.updateMultichainAccount({
        deviceStaticSessionId: deviceState,
        multichainAccount: {
            accountIndex: preferences.index,
            name: preferences.name ?? null,
            icon: preferences.icon ?? null,
            colour: preferences.colour ?? null,
            isArchived: preferences.isArchived === true,
            isCreatedByUser: preferences.isCreatedByUser === true,
            addedNetworkSymbols: preferences.addedNetworkSymbols ?? [],
            hiddenNetworkSymbols: preferences.hiddenNetworkSymbols ?? [],
            disabledAccountTypes: preferences.disabledAccountTypes ?? [],
        },
    });

    if (!result.success) {
        // The choice is not lost: it stays on this computer and is uploaded on a later try.
        saveLocally(true);
        suiteSyncErrorHandler({
            error: result.error,
            dispatch,
            deviceStaticSessionId: deviceState,
        });

        return true;
    }

    saveLocally(false);

    return true;
});

type CreateMultichainAccountThunkState = MultichainAccountsRootState &
    SaveMultichainAccountThunkState;

type CreateMultichainAccountThunkDeps = SaveMultichainAccountThunkDeps;

type CreateMultichainAccountParams = {
    name: string;
    icon: MultichainAccountIcon;
    colour: string;
};

/**
 * Adds an empty multi-chain account at the next number. It holds no network yet: networks are
 * added when the user first receives on them, so no key is derived here and no device is needed.
 */
export const createMultichainAccountThunk = createThunk<
    void,
    CreateMultichainAccountParams,
    { state: CreateMultichainAccountThunkState; extra: CreateMultichainAccountThunkDeps }
>(`${ACTION_PREFIX}/create`, async ({ name, icon, colour }, { dispatch, getState }) => {
    const deviceState = selectDeviceStaticSessionId(getState());

    if (deviceState === null) {
        return;
    }

    const index = selectNextMultichainAccountIndex(getState());
    const isSaved = await dispatch(
        saveMultichainAccountThunk({
            preferences: { deviceState, index, name, icon, colour, isCreatedByUser: true },
        }),
    ).unwrap();

    if (isSaved) {
        dispatch(
            notificationsActions.addToast({
                type: 'plain-message',
                translationKey: 'TR_NS_ACCOUNT_CREATED',
            }),
        );
    }
});

type UpdateMultichainAccountThunkState = SaveMultichainAccountThunkState;

type UpdateMultichainAccountThunkDeps = SaveMultichainAccountThunkDeps;

type UpdateMultichainAccountParams = {
    id: MultichainAccountId;
    changes: Partial<Omit<MultichainAccountPreferences, 'deviceState' | 'index' | 'isPendingSync'>>;
};

/** Changes what the user chose for an account, on top of what is saved for it. */
export const updateMultichainAccountThunk = createThunk<
    boolean,
    UpdateMultichainAccountParams,
    { state: UpdateMultichainAccountThunkState; extra: UpdateMultichainAccountThunkDeps }
>(`${ACTION_PREFIX}/update`, ({ id, changes }, { dispatch, getState }) => {
    const deviceState = selectDeviceStaticSessionId(getState());

    if (deviceState === null) {
        return false;
    }

    const index = Number(id.slice(id.lastIndexOf('/') + 1));
    const current = selectEffectiveMultichainAccountPreferences(getState())[id];

    return dispatch(
        saveMultichainAccountThunk({
            preferences: { ...current, deviceState, index, ...changes },
        }),
    ).unwrap();
});
