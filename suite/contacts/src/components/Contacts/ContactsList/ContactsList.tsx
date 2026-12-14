import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectIsContactsWardEnabled } from '@suite-common/contacts';
import { type SuiteSyncDataRootState, selectSuiteSyncContacts } from '@suite-common/suite-sync';
import { Banner, Card, Column, Paragraph } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';

import { ContactRow } from './ContactRow/ContactRow';
import { UnknownRequestsCard } from './UnknownRequestsCard';

export type ContactsListProps = {
    staticSessionId: StaticSessionId;
};

export const ContactsList = ({ staticSessionId }: ContactsListProps) => {
    const { walletDescriptor } = parseStaticSessionId(staticSessionId);
    const contacts = useSelector((state: SuiteSyncDataRootState) =>
        selectSuiteSyncContacts(state, walletDescriptor),
    );
    const isContactsWardEnabled = useSelector(selectIsContactsWardEnabled);

    return (
        <Column gap={16} alignItems="stretch">
            <UnknownRequestsCard
                staticSessionId={staticSessionId}
                contactNpubs={contacts.map(contact => contact.npub)}
            />

            {!isContactsWardEnabled && (
                <Banner
                    intent="warning"
                    description={<Translation id="TR_CONTACTS_EXPERIMENTAL_FEATURES_OFF" />}
                />
            )}

            {/* "Add contact" is in the page header. */}
            {contacts.length === 0 ? (
                <Card data-testid="@contacts/list">
                    <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_CONTACTS_EMPTY" />
                    </Paragraph>
                </Card>
            ) : (
                <Column gap={8} alignItems="stretch" data-testid="@contacts/list">
                    {contacts.map(contact => (
                        <ContactRow
                            key={contact.id}
                            staticSessionId={staticSessionId}
                            npub={contact.npub}
                            name={contact.name}
                        />
                    ))}
                </Column>
            )}
        </Column>
    );
};
