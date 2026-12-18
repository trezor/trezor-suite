import { useSelector } from 'react-redux';

import { type SuiteSyncDataRootState, selectSuiteSyncContacts } from '@suite-common/suite-sync';
import { Card, Column, H3, Paragraph } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';

import { ContactRow } from './ContactRow/ContactRow';

export type ContactsListProps = {
    staticSessionId: StaticSessionId;
};

export const ContactsList = ({ staticSessionId }: ContactsListProps) => {
    const { walletDescriptor } = parseStaticSessionId(staticSessionId);
    const contacts = useSelector((state: SuiteSyncDataRootState) =>
        selectSuiteSyncContacts(state, walletDescriptor),
    );

    // "Add contact" is in the page header.
    return (
        <Card data-testid="@contacts/list">
            <Column gap={12} alignItems="stretch" hasDivider>
                <H3>Contacts</H3>
                {contacts.length === 0 && (
                    <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                        No contacts yet. Add a contact with their payment card and the name your
                        Trezor should show when you pay them.
                    </Paragraph>
                )}
                {contacts.map(contact => (
                    <ContactRow
                        key={contact.id}
                        staticSessionId={staticSessionId}
                        contactId={contact.contactId}
                        name={contact.name}
                    />
                ))}
            </Column>
        </Card>
    );
};
