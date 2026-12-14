import { useContactsInbox } from './useContactsInbox';

/**
 * Keeps the selected wallet's inbox open anywhere in Suite, not only on the Contacts page, so an
 * address request or answer shows up as soon as the other Suite sends it. Opening the inbox reads
 * the wallet's npub too; the contacts setup and My identity show why it did not open.
 */
export const ContactsInboxKeeper = () => {
    useContactsInbox();

    return null;
};
