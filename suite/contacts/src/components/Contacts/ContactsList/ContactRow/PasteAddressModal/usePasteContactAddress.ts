import { useState } from 'react';
import { useDispatch } from 'react-redux';

import { type ContactsError, addContactAddressThunk } from '@suite-common/contacts';

type UsePasteContactAddressParams = {
    npub: string;
    onSaved: () => void;
};

export const usePasteContactAddress = ({ npub, onSaved }: UsePasteContactAddressParams) => {
    const [text, setText] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<ContactsError>();
    const dispatch = useDispatch();

    const save = async () => {
        setIsSaving(true);
        setError(undefined);

        const result = await dispatch(addContactAddressThunk({ npub, text })).unwrap();

        setIsSaving(false);

        if (result.success) {
            onSaved();
        } else {
            setError(result.error);
        }
    };

    return { text, setText, isSaving, error, save };
};
