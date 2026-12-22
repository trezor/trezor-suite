import { useState } from 'react';
import { useSelector } from 'react-redux';

import {
    type ContactsError,
    addContactThunk,
    parseContactCard,
    validateContactName,
} from '@suite-common/contacts';
import { type SuiteSyncDataRootState, selectSuiteSyncContacts } from '@suite-common/suite-sync';
import { type StaticSessionId } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { parseStaticSessionId } from '@trezor/device-utils';
import { injectDispatch } from '@trezor/redux-utils';

export type AddContactStep = 'editing' | 'confirming';

type UseAddContactFormParams = {
    staticSessionId: StaticSessionId;
    onAdded: () => void;
};

export const useAddContactForm = ({ staticSessionId, onAdded }: UseAddContactFormParams) => {
    const [card, setCard] = useState('');
    const [name, setName] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [step, setStep] = useState<AddContactStep>('editing');
    const [error, setError] = useState<ContactsError>();
    const { dispatch } = useServices(injectDispatch);
    const contacts = useSelector((state: SuiteSyncDataRootState) =>
        selectSuiteSyncContacts(state, parseStaticSessionId(staticSessionId).walletDescriptor),
    );

    const cardResult = parseContactCard(card);
    const existingContact = cardResult.success
        ? contacts.find(contact => contact.contactId === cardResult.payload.contactId)
        : undefined;
    // A payment card of a contact the wallet has only adds the address, so no name is asked.
    const isNameNeeded = existingContact === undefined;
    const nameResult = validateContactName(name);
    // Show field errors only once the user typed something or tried to submit.
    const cardError = (isSubmitted || card !== '') && !cardResult.success;
    const nameError =
        isNameNeeded && (isSubmitted || name !== '') && !nameResult.success
            ? nameResult.error
            : undefined;

    const submit = async () => {
        setIsSubmitted(true);

        if (!cardResult.success || (isNameNeeded && !nameResult.success)) {
            return;
        }

        setError(undefined);
        setStep('confirming');
        const result = await dispatch(addContactThunk({ card, name })).unwrap();

        if (!result.success) {
            setError(result.error);
            setStep('editing');

            return;
        }

        onAdded();
    };

    return {
        card,
        setCard,
        name,
        setName,
        cardError,
        nameError,
        existingContactName: existingContact?.name,
        canonicalContactId: cardResult.success ? cardResult.payload.contactId : undefined,
        hasAddress: cardResult.success && cardResult.payload.share !== undefined,
        step,
        error,
        submit,
    };
};
