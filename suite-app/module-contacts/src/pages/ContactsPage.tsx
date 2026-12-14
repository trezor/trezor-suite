import { useState } from 'react';

import {
    AddContactAction,
    Contacts,
    type ContactsTab,
    selectIsContactsAvailable,
    selectPendingContactAddressRequestCount,
} from '@suite/contacts';
import { Translation } from '@suite/intl';
import { Badge, Banner, Row } from '@trezor/components';
import {
    BasicName,
    type NavigationItem,
    PageHeader,
    SubpageNavigation,
    useLayout,
    useSelector,
} from '@trezor/suite';

type ContactsHeaderProps = {
    tab: ContactsTab;
    onTabChange: (tab: ContactsTab) => void;
};

/** The same header and sub-tabs as an account or Settings, with "Add contact" as the header action. */
const ContactsHeader = ({ tab, onTabChange }: ContactsHeaderProps) => {
    const pendingRequestCount = useSelector(selectPendingContactAddressRequestCount);

    const tabs: NavigationItem<ContactsTab>[] = [
        {
            id: 'contacts',
            callback: () => onTabChange('contacts'),
            title: (
                <Row gap={8}>
                    <Translation id="TR_CONTACTS" />
                    {pendingRequestCount > 0 && (
                        <Badge size="small" intent="critical">
                            {pendingRequestCount}
                        </Badge>
                    )}
                </Row>
            ),
            'data-testid': '@contacts/tab/contacts',
        },
        {
            id: 'identity',
            callback: () => onTabChange('identity'),
            title: <Translation id="TR_CONTACTS_TAB_IDENTITY" />,
            'data-testid': '@contacts/tab/identity',
        },
    ];

    return (
        <>
            <PageHeader>
                <BasicName>
                    <Translation id="TR_CONTACTS" />
                </BasicName>
                <AddContactAction />
            </PageHeader>
            <SubpageNavigation data-testid="@contacts/menu" items={tabs} activeItemId={tab} />
        </>
    );
};

export const ContactsPage = () => {
    const isContactsAvailable = useSelector(selectIsContactsAvailable);
    const [tab, setTab] = useState<ContactsTab>('contacts');

    useLayout(
        'Contacts',
        isContactsAvailable ? <ContactsHeader tab={tab} onTabChange={setTab} /> : <PageHeader />,
    );

    // Debug mode can be turned off by a keyboard shortcut while the page is open, so the gate lives
    // here as well as on the sidebar item.
    if (!isContactsAvailable) {
        return (
            <Banner intent="warning" description={<Translation id="TR_CONTACTS_UNAVAILABLE" />} />
        );
    }

    return <Contacts tab={tab} />;
};
