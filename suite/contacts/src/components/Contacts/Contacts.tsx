import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import {
    type SuiteSyncDataRootState,
    selectIsSuiteSyncEnabled,
    selectSuiteSyncContacts,
} from '@suite-common/suite-sync';
import { Badge, Banner, Column, Row, Tabs } from '@trezor/components';
import { parseStaticSessionId } from '@trezor/device-utils';

import { ContactsList } from './ContactsList/ContactsList';
import { UnknownRequestsCard } from './ContactsList/UnknownRequestsCard';
import { IdentityCard } from './IdentityCard/IdentityCard';
import { MessagingCard } from './MessagingCard/MessagingCard';
import { selectPendingContactAddressRequestCount } from '../../contactsSelectors';

type ContactsTab = 'identity' | 'contacts';

/**
 * The selected wallet's contacts in two tabs: its own identity (the contact ID anyone may share
 * and whether contacts can reach it over nostr relays), and the contacts it pays by name with
 * the address requests they sent. Contacts live in the wallet's Suite Sync and in its own WARD on
 * the Trezor, standard and passphrase wallets alike.
 */
export const Contacts = () => {
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);
    const hasContacts = useSelector(
        (state: SuiteSyncDataRootState) =>
            staticSessionId !== null &&
            selectSuiteSyncContacts(state, parseStaticSessionId(staticSessionId).walletDescriptor)
                .length > 0,
    );
    const pendingRequestCount = useSelector(selectPendingContactAddressRequestCount);
    const [pickedTab, setPickedTab] = useState<ContactsTab>();
    // Until the user picks one, a wallet without contacts or requests shows its contact ID, to
    // hand it out first; the choice follows the data as Suite Sync and the inbox load.
    const tab = pickedTab ?? (hasContacts || pendingRequestCount > 0 ? 'contacts' : 'identity');

    return (
        <Column gap={16} alignItems="stretch">
            <Tabs activeItemId={tab}>
                <Tabs.Item
                    id="identity"
                    onClick={() => setPickedTab('identity')}
                    data-testid="@contacts/tab/identity"
                >
                    <Translation id="TR_CONTACTS_TAB_IDENTITY" />
                </Tabs.Item>
                <Tabs.Item
                    id="contacts"
                    onClick={() => setPickedTab('contacts')}
                    data-testid="@contacts/tab/contacts"
                >
                    <Row gap={8}>
                        <Translation id="TR_CONTACTS" />
                        {pendingRequestCount > 0 && (
                            <Badge size="small" intent="critical">
                                {pendingRequestCount}
                            </Badge>
                        )}
                    </Row>
                </Tabs.Item>
            </Tabs>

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
