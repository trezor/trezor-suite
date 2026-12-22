import {
    type AttestContactAddressThunkState,
    type ContactsError,
    attestContactAddressThunk,
    encodeContactCard,
} from '@suite-common/contacts';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import {
    type GetFreshContactAddressesState,
    getFreshContactAddresses,
} from './getFreshContactAddresses';

type CreateContactCardThunkParams = {
    accountKey: AccountKey;
};

type CreateContactCardThunkState = AttestContactAddressThunkState & GetFreshContactAddressesState;

/**
 * A payment card of the selected wallet: its contact ID with a fresh receive address of the
 * account, which its Trezor attests silently. Whoever adds the card pays the wallet by name, as
 * often as they like, to that one address.
 */
export const createContactCardThunk = createThunk<
    Result<string, ContactsError>,
    CreateContactCardThunkParams,
    { state: CreateContactCardThunkState }
>('@suite/contacts/createContactCardThunk', async ({ accountKey }, { dispatch, getState }) => {
    const account = selectAccountByKey(getState(), accountKey);

    if (!account) {
        return err({ type: 'UnsupportedAccount' });
    }

    // Without the account's addresses, Suite cannot tell a fresh one from a used one.
    if (account.addresses === undefined) {
        return err({ type: 'AccountNotReady' });
    }

    const [address] = getFreshContactAddresses(getState(), account, 1);

    if (address === undefined) {
        return err({ type: 'NoFreshAddress' });
    }

    const share = await dispatch(attestContactAddressThunk({ accountKey, address })).unwrap();

    return share.success ? ok(encodeContactCard(share.payload)) : share;
});
