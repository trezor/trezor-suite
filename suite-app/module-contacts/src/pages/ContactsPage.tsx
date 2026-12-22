import { AddContactAction, Contacts, selectIsContactsAvailable } from '@suite/contacts';
import { Banner } from '@trezor/components';
import { BasicName, PageHeader, useLayout, useSelector } from '@trezor/suite';

/** The same header as an account or Settings, with "Add contact" as the header action. */
const ContactsHeader = () => (
    <PageHeader>
        <BasicName>Contacts</BasicName>
        <AddContactAction />
    </PageHeader>
);

export const ContactsPage = () => {
    const isContactsAvailable = useSelector(selectIsContactsAvailable);

    useLayout('Contacts', isContactsAvailable ? <ContactsHeader /> : <PageHeader />);

    // Debug mode can be turned off by a keyboard shortcut while the page is open, so the gate lives
    // here as well as on the sidebar item.
    if (!isContactsAvailable) {
        return (
            <Banner
                intent="warning"
                description="Contacts need Trezor Suite desktop with debug mode on and the Contacts switch on in Debug settings."
            />
        );
    }

    return <Contacts />;
};
