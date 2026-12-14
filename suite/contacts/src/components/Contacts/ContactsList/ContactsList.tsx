import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectIsContactsWardEnabled } from '@suite-common/contacts';
import { type SuiteSyncDataRootState, selectSuiteSyncContacts } from '@suite-common/suite-sync';
import { Banner, Button, Card, Column, H3, Paragraph, Row } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';

import { AddContactModal } from './AddContactModal/AddContactModal';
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
    const [isAddContactOpen, setIsAddContactOpen] = useState(false);

    return (
        <Column gap={16} alignItems="stretch">
            <UnknownRequestsCard
                staticSessionId={staticSessionId}
                contactNpubs={contacts.map(contact => contact.npub)}
            />

            <Card data-testid="@contacts/list">
                <Column gap={12} alignItems="stretch">
                    <Row justifyContent="space-between">
                        <H3>
                            <Translation id="TR_CONTACTS" />
                        </H3>
                        <Button
                            size="small"
                            isDisabled={!isContactsWardEnabled}
                            onClick={() => setIsAddContactOpen(true)}
                            data-testid="@contacts/add"
                        >
                            <Translation id="TR_CONTACTS_ADD" />
                        </Button>
                    </Row>

                    {!isContactsWardEnabled && (
                        <Banner
                            intent="warning"
                            description={<Translation id="TR_CONTACTS_EXPERIMENTAL_FEATURES_OFF" />}
                        />
                    )}

                    {contacts.length === 0 ? (
                        <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <Translation id="TR_CONTACTS_EMPTY" />
                        </Paragraph>
                    ) : (
                        <Column gap={8} alignItems="stretch">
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

                {isAddContactOpen && (
                    <AddContactModal
                        staticSessionId={staticSessionId}
                        onClose={() => setIsAddContactOpen(false)}
                    />
                )}
            </Card>
        </Column>
    );
};
