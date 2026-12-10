import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import { Banner, Column } from '@trezor/components';

import { ContactsList } from './ContactsList/ContactsList';
import { IdentityCard } from './IdentityCard/IdentityCard';
import { MessagingCard } from './MessagingCard/MessagingCard';
import { ShareAddressCard } from './ShareAddressCard/ShareAddressCard';

/**
 * The selected wallet's contact ID, which anyone may share, its address requests over nostr
 * relays, the addresses it shares with contacts, and the contacts it pays by name. Those live in
 * the wallet's Suite Sync and in its own WARD on the Trezor, standard and passphrase wallets alike.
 */
export const Contacts = () => {
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);

    return (
        <Column gap={16} alignItems="stretch">
            <IdentityCard />
            <MessagingCard />
            <ShareAddressCard />

            {!isSuiteSyncEnabled && (
                <Banner
                    intent="warning"
                    description={<Translation id="TR_CONTACTS_SUITE_SYNC_OFF" />}
                />
            )}
            {isSuiteSyncEnabled && staticSessionId !== null && (
                <ContactsList staticSessionId={staticSessionId} />
            )}
        </Column>
    );
};
