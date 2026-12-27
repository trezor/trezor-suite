import { type MultichainAccountPreferences } from '@suite/settings';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { updateMultichainAccountThunk } from '../multichainAccounts/multichainAccountThunks';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type MultichainAccountChanges = Partial<
    Omit<MultichainAccountPreferences, 'deviceState' | 'index'>
>;

/** Saves what the user chose for an account, to Suite Sync when it is on for the wallet. */
export const useUpdateMultichainAccount = (multichainAccountId: MultichainAccountId) => {
    const { dispatch } = useServices(injectDispatch);

    return (changes: MultichainAccountChanges) =>
        dispatch(updateMultichainAccountThunk({ id: multichainAccountId, changes }));
};
