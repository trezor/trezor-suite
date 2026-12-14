import { useState } from 'react';

import { type ContactsError, dismissContactAddressRequestThunk } from '@suite-common/contacts';
import { type AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type AnswerAddressRequestResult,
    answerAddressRequestThunk,
} from '../../../../answerAddressRequestThunk';

type UseAnswerAddressRequestParams = {
    npub: string;
    slip44: number;
    /** With what went to the requester. */
    onSent: (result: AnswerAddressRequestResult) => void;
};

export const useAnswerAddressRequest = ({
    npub,
    slip44,
    onSent,
}: UseAnswerAddressRequestParams) => {
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<ContactsError>();
    const { dispatch } = useServices(injectDispatch);

    const send = async (accountKey: AccountKey) => {
        setIsSending(true);
        setError(undefined);

        const result = await dispatch(
            answerAddressRequestThunk({ npub, slip44, accountKey, isAutomatic: false }),
        ).unwrap();

        setIsSending(false);

        if (result.success) {
            onSent(result.payload);
        } else {
            setError(result.error);
        }
    };

    const dismiss = () => dispatch(dismissContactAddressRequestThunk({ npub, slip44 }));

    return { isSending, error, send, dismiss };
};
