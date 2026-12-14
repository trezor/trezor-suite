import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectIsContactsWardEnabled } from '@suite-common/contacts';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import { Button } from '@trezor/components';
import { PlusIcon } from '@trezor/icons';

import { AddContactModal } from './AddContactModal';

/**
 * "Add contact" for the page header, like the actions in an account's header. Hidden without a
 * wallet or Suite Sync, where the Contacts tab says why; disabled without the device's
 * experimental features, which the list explains.
 */
export const AddContactAction = () => {
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);
    const isContactsWardEnabled = useSelector(selectIsContactsWardEnabled);
    const [isOpen, setIsOpen] = useState(false);

    if (staticSessionId === null || !isSuiteSyncEnabled) return null;

    return (
        <>
            <Button
                size="small"
                iconLeft={PlusIcon}
                isDisabled={!isContactsWardEnabled}
                onClick={() => setIsOpen(true)}
                data-testid="@contacts/add"
            >
                <Translation id="TR_CONTACTS_ADD" />
            </Button>
            {isOpen && (
                <AddContactModal
                    staticSessionId={staticSessionId}
                    onClose={() => setIsOpen(false)}
                />
            )}
        </>
    );
};
