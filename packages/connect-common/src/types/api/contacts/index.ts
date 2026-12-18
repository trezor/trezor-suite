import type { contactAttestMessagingKey } from './contactAttestMessagingKey';
import type { contactAuthorize } from './contactAuthorize';
import type { contactGetIdentity } from './contactGetIdentity';

// Pay to contact: the wallet's contact identity and the names of its contacts.
export type TrezorConnectContacts = {
    contactGetIdentity: typeof contactGetIdentity;
    contactAuthorize: typeof contactAuthorize;
    contactAttestMessagingKey: typeof contactAttestMessagingKey;
};
