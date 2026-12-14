import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import { Banner, Column } from '@trezor/components';

import { ContactsList } from './ContactsList/ContactsList';
import { UnknownRequestsCard } from './ContactsList/UnknownRequestsCard';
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
 * the Trezor, standard and passphrase wallets alike. The page header holds the tabs.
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

            {tab === 'contacts' && !isSuiteSyncEnabled && (
                <>
                    <Banner
                        intent="warning"
                        description={<Translation id="TR_CONTACTS_SUITE_SYNC_OFF" />}
                    />
                    {/* Requests arrive without Suite Sync; with no contacts, all of them show here. */}
                    {staticSessionId !== null && (
                        <UnknownRequestsCard staticSessionId={staticSessionId} contactNpubs={[]} />
                    )}
                </>
            )}
            {tab === 'contacts' && isSuiteSyncEnabled && staticSessionId !== null && (
                <ContactsList staticSessionId={staticSessionId} />
            )}
        </Column>
    );
};
