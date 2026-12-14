import { useState } from 'react';

import { type ContactsError } from '@suite-common/contacts';
import { type Result } from '@trezor/type-utils';

/** A contacts button's action: whether it runs, and why it failed the last time. */
export const useContactsAction = (runAction: () => Promise<Result<unknown, ContactsError>>) => {
    const [isRunning, setIsRunning] = useState(false);
    const [error, setError] = useState<ContactsError>();

    const run = async () => {
        setIsRunning(true);
        setError(undefined);

        try {
            const result = await runAction();

            setError(result.success ? undefined : result.error);
        } finally {
            setIsRunning(false);
        }
    };

    return { isRunning, error, run };
};
