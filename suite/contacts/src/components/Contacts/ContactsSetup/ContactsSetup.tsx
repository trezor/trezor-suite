import { useState } from 'react';
import { useSelector } from 'react-redux';

import {
    type ContactsRootState,
    selectIsContactsSetupHidden,
    setContactsSetupHidden,
} from '@suite-common/contacts';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { ContactsSetupCard } from './ContactsSetupCard';
import { ContactsSetupSummaryBanner } from './ContactsSetupSummaryBanner';
import { selectContactsSetupSummary } from '../../../contactsSetupSelectors';

/**
 * What contacts need from the selected wallet, as steps the user can take here. Open while Suite
 * Sync or the Trezor's experimental features need the user, one line with a way back otherwise.
 */
export const ContactsSetup = () => {
    const summary = useSelector(selectContactsSetupSummary);
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const isHidden = useSelector((state: ContactsRootState) =>
        staticSessionId ? selectIsContactsSetupHidden(state, staticSessionId) : undefined,
    );
    // Opens at mount where the user has something to do, and stays open while they work through
    // it. It does not open for a wallet that is only being checked, so switching wallets does not
    // flash it. The store keeps the user's Hide or Show per wallet, as switching tabs unmounts it.
    const [isExpanded, setIsExpanded] = useState(() =>
        isHidden === undefined
            ? summary === 'attention' || summary === 'key-missing' || summary === 'messaging-failed'
            : !isHidden,
    );
    const { dispatch } = useServices(injectDispatch);

    const changeVisibility = (isShown: boolean) => {
        setIsExpanded(isShown);

        if (staticSessionId !== null) {
            dispatch(setContactsSetupHidden({ staticSessionId, isHidden: !isShown }));
        }
    };

    if (summary === 'attention' || isExpanded) {
        return (
            <ContactsSetupCard
                onHide={summary === 'attention' ? undefined : () => changeVisibility(false)}
            />
        );
    }

    return <ContactsSetupSummaryBanner summary={summary} onShow={() => changeVisibility(true)} />;
};
