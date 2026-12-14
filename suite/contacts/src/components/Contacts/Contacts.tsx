import { useSelector } from 'react-redux';

import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import { Column } from '@trezor/components';

import { ContactsList } from './ContactsList/ContactsList';
import { UnknownRequestsCard } from './ContactsList/UnknownRequestsCard';
import { ContactsSetup } from './ContactsSetup/ContactsSetup';
import { IdentityCard } from './IdentityCard/IdentityCard';
import { MessagingCard } from './MessagingCard/MessagingCard';

export type ContactsTab = 'contacts' | 'identity';

export type ContactsProps = {
    tab: ContactsTab;
};

/**
 * The selected wallet's contacts in two tabs: the contacts it pays by name with the address
 * requests they sent, and its own identity (the contact ID anyone may share and whether contacts
 * can reach it over nostr relays). Contacts live in the wallet's Suite Sync and in its own WARD on
 * the Trezor, standard and passphrase wallets alike. The page header holds the tabs. The Contacts
 * tab starts with the setup of what contacts need: Suite Sync, the Trezor's experimental features,
 * the relays and the messaging key.
 */
export const Contacts = ({ tab }: ContactsProps) => {
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);

    return (
        <Column gap={16} alignItems="stretch">
            {tab === 'identity' && (
                <>
                    <IdentityCard />
                    <MessagingCard />
                </>
            )}

            {tab === 'contacts' && (
                <>
                    {/* Remounted per wallet: it opens as that wallet needs, with fresh forms. */}
                    <ContactsSetup key={staticSessionId ?? 'no-wallet'} />
                    {/* Requests arrive without Suite Sync; with no contacts, all of them show here. */}
                    {staticSessionId !== null && !isSuiteSyncEnabled && (
                        <UnknownRequestsCard staticSessionId={staticSessionId} contactNpubs={[]} />
                    )}
                    {staticSessionId !== null && isSuiteSyncEnabled && (
                        <ContactsList staticSessionId={staticSessionId} />
                    )}
                </>
            )}
        </Column>
    );
};
