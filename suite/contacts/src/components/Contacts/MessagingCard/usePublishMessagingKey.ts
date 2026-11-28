import { useState } from 'react';
import { useDispatch } from 'react-redux';

import { type ContactsError, publishContactsHotKeyThunk } from '@suite-common/contacts';

export const usePublishMessagingKey = () => {
    const [isPublishing, setIsPublishing] = useState(false);
    const [error, setError] = useState<ContactsError>();
    const dispatch = useDispatch();

    const publish = async () => {
        setIsPublishing(true);
        setError(undefined);

        const result = await dispatch(publishContactsHotKeyThunk()).unwrap();

        setIsPublishing(false);
        setError(result.success ? undefined : result.error);
    };

    return { isPublishing, error, publish };
};
