import { useState } from 'react';

import { type ContactsError } from '@suite-common/contacts';
import { type AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { createContactCardThunk } from '../../../createContactCardThunk';

/** The payment card created last on this page; a new one takes a new address. */
export const usePaymentCard = () => {
    const [card, setCard] = useState<string>();
    const [error, setError] = useState<ContactsError>();
    const [pendingAccountKey, setPendingAccountKey] = useState<AccountKey>();
    const { dispatch } = useServices(injectDispatch);

    const create = async (accountKey: AccountKey) => {
        setPendingAccountKey(accountKey);
        const result = await dispatch(createContactCardThunk({ accountKey })).unwrap();
        setPendingAccountKey(undefined);
        setCard(result.success ? result.payload : undefined);
        setError(result.success ? undefined : result.error);
    };

    return { card, error, pendingAccountKey, create };
};
