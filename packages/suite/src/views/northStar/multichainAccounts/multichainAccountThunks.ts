import {
    type MultichainAccountPreferences,
    type SuiteSettingsRootState,
    selectMultichainAccountPreferences,
    suiteSettingsActions,
} from '@suite/settings';
import { type DeviceRootState, selectDeviceStaticSessionId } from '@suite-common/device';
import { notificationsActions } from '@suite-common/toast-notifications';
import { createThunk } from '@trezor/redux-utils';

import {
    type MultichainAccountsRootState,
    selectNextMultichainAccountIndex,
} from './multichainAccountSelectors';
import { type MultichainAccountIcon, type MultichainAccountId } from './multichainAccountTypes';
import { getMultichainAccountId } from './multichainAccountUtils';

const ACTION_PREFIX = '@suite/north-star/multichain-accounts';

type CreateMultichainAccountThunkState = MultichainAccountsRootState;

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
    { state: CreateMultichainAccountThunkState }
>(`${ACTION_PREFIX}/create`, ({ name, icon, colour }, { dispatch, getState }) => {
    const deviceState = selectDeviceStaticSessionId(getState());

    if (deviceState === null) {
        return;
    }

    const index = selectNextMultichainAccountIndex(getState());

    dispatch(
        suiteSettingsActions.updateMultichainAccount({
            id: getMultichainAccountId(deviceState, index),
            preferences: { deviceState, index, name, icon, colour, isCreatedByUser: true },
        }),
    );
    dispatch(
        notificationsActions.addToast({
            type: 'plain-message',
            translationKey: 'TR_NS_ACCOUNT_CREATED',
        }),
    );
});

type UpdateMultichainAccountThunkState = DeviceRootState & SuiteSettingsRootState;

type UpdateMultichainAccountParams = {
    id: MultichainAccountId;
    changes: Partial<Omit<MultichainAccountPreferences, 'deviceState' | 'index'>>;
};

/** Changes what the user chose for an account. It stays on this computer. */
export const updateMultichainAccountThunk = createThunk<
    void,
    UpdateMultichainAccountParams,
    { state: UpdateMultichainAccountThunkState }
>(`${ACTION_PREFIX}/update`, ({ id, changes }, { dispatch, getState }) => {
    const deviceState = selectDeviceStaticSessionId(getState());

    if (deviceState === null) {
        return;
    }

    const index = Number(id.slice(id.lastIndexOf('/') + 1));
    const current = selectMultichainAccountPreferences(getState())?.[id];

    dispatch(
        suiteSettingsActions.updateMultichainAccount({
            id,
            preferences: { ...current, deviceState, index, ...changes },
        }),
    );
});
