import { useContactsInbox } from './useContactsInbox';
import { useContactIdentity } from '../IdentityCard/useContactIdentity';

/**
 * Keeps the selected wallet's inbox open anywhere in Suite, not only on the Contacts page, so an
 * address request or answer shows up as soon as the other Suite sends it.
 */
export const ContactsInboxKeeper = () => {
    useContactIdentity();
    useContactsInbox();

    return null;
};
