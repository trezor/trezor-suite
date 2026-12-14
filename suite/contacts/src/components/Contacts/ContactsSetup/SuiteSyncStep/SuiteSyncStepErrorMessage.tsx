import { Translation } from '@suite/intl';
import { type ContactsError } from '@suite-common/contacts';

import { ContactsErrorMessage } from '../../ContactsErrorMessage';

export type SuiteSyncStepErrorMessageProps = {
    error: ContactsError;
};

export const SuiteSyncStepErrorMessage = ({ error }: SuiteSyncStepErrorMessageProps) => {
    switch (error.type) {
        // Not "Nothing was changed": Suite Sync is on before the Trezor is asked, so after a cancel
        // the step asks only to allow it.
        case 'Cancelled':
            return <Translation id="TR_CONTACTS_SETUP_SUITE_SYNC_CANCELLED" />;
        case 'SuiteSyncFailed':
            return <Translation id="TR_CONTACTS_SETUP_SUITE_SYNC_FAILED" />;
        default:
            return <ContactsErrorMessage error={error} />;
    }
};
