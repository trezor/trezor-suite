import { useSelector } from 'react-redux';

import { selectIsContactsExperimentalFeaturesOn } from '@suite-common/contacts';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import { Banner, Column } from '@trezor/components';

import { ContactsList } from './ContactsList/ContactsList';
import { IdentityCard } from './IdentityCard/IdentityCard';
import { MessagingCard } from './MessagingCard/MessagingCard';
import { PaymentCard } from './PaymentCard/PaymentCard';

/**
 * The selected wallet's contacts on one page: its own contact ID and payment card, whether
 * contacts can reach it over nostr relays, and the contacts it pays by name. Contacts live in the wallet's Suite Sync,
 * with the wallet's Trezor's authorization of each name. Contacts' address requests are answered
 * on their own, so the page lists none.
 */
export const Contacts = () => {
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);
    const isExperimentalFeaturesOn = useSelector(selectIsContactsExperimentalFeaturesOn);

    return (
        <Column gap={16} alignItems="stretch">
            {!isSuiteSyncEnabled && (
                <Banner
                    intent="warning"
                    description="Contacts live in Suite Sync. Turn it on in Settings, under Labeling, to add contacts."
                />
            )}
            {!isExperimentalFeaturesOn && (
                <Banner
                    intent="warning"
                    description="Contacts need your Trezor's experimental features. Turn them on in Debug settings."
                />
            )}

            <IdentityCard />
            <PaymentCard />
            <MessagingCard />

            {staticSessionId !== null && isSuiteSyncEnabled && (
                <ContactsList staticSessionId={staticSessionId} />
            )}
        </Column>
    );
};
