import { useState } from 'react';
import { useSelector } from 'react-redux';

import { selectIsContactsExperimentalFeaturesOn } from '@suite-common/contacts';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import { Button } from '@trezor/components';
import { PlusIcon } from '@trezor/icons';

import { AddContactModal } from './AddContactModal';

/**
 * "Add contact" for the page header, like the actions in an account's header. Hidden without a
 * wallet or Suite Sync, and disabled without the device's experimental features, which the banner
 * at the top of the page explains.
 */
export const AddContactAction = () => {
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);
    const isExperimentalFeaturesOn = useSelector(selectIsContactsExperimentalFeaturesOn);
    const [isOpen, setIsOpen] = useState(false);

    if (staticSessionId === null || !isSuiteSyncEnabled) return null;

    return (
        <>
            <Button
                size="small"
                iconLeft={PlusIcon}
                isDisabled={!isExperimentalFeaturesOn}
                onClick={() => setIsOpen(true)}
                data-testid="@contacts/add"
            >
                Add contact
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
