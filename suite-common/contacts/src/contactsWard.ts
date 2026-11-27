import { hex } from '@scure/base';

import TrezorConnect, { type WarddSession } from '@trezor/connect';
import { type Result, err, ok } from '@trezor/type-utils';

import { getContactNameValueHex } from './contactName';
import {
    type ContactsError,
    getContactsErrorFromConnect,
    getWarddErrorCode,
} from './contactsErrors';
import { type ContactWardStatus } from './contactsSlice';
import { type ContactsDevice, getConnectDevice } from './contactsThunkHelpers';

/**
 * The WARD domain of the contact roster. The Trezor reads the contact's name from it when it
 * shows a payment to the contact, so the key must match the firmware's (`contacts.WARD_DOMAIN`).
 */
export const CONTACT_WARD_APP_ID = 'contacts';

/** The WARD identifier of a contact: the UTF-8 bytes of its lower-case npub, as hex. */
export const getContactWardIdentifierHex = (npub: string) =>
    hex.encode(new TextEncoder().encode(npub.toLowerCase()));

const DISPLAY_TITLE = 'Contact';

type ContactWardParams = {
    contactsDevice: ContactsDevice;
    npub: string;
};

const getContactWardEntry = ({ contactsDevice, npub }: ContactWardParams) => ({
    device: getConnectDevice(contactsDevice),
    app_id: CONTACT_WARD_APP_ID,
    identifier: getContactWardIdentifierHex(npub),
});

type QueueContactNameParams = ContactWardParams & { name: string };

/** The Trezor confirms the name and holds it in its queue until wardd publishes it. */
export const queueContactName = async ({
    name,
    ...params
}: QueueContactNameParams): Promise<Result<void, ContactsError>> => {
    const response = await TrezorConnect.wardQueueSetEntry({
        ...getContactWardEntry(params),
        value: getContactNameValueHex(name),
    });

    return response.success ? ok() : err(getContactsErrorFromConnect(response.error));
};

type FlushContactsQueueParams = {
    contactsDevice: ContactsDevice;
    wardd: WarddSession;
};

/**
 * Publishes the Trezor's queue through wardd. Whatever stops the flush (wardd down or refusing,
 * the user cancelling a conflict screen) leaves the change queued on the Trezor, and the next
 * write publishes it. Only a conflict means the Trezor dropped it.
 */
export const flushContactsQueue = async ({
    contactsDevice,
    wardd,
}: FlushContactsQueueParams): Promise<Result<ContactWardStatus, ContactsError>> => {
    const response = await TrezorConnect.wardRelay({
        device: getConnectDevice(contactsDevice),
        ...wardd,
        op: 'flush',
    });

    if (!response.success) {
        return getWarddErrorCode(response.error.message) === 'wm_conflict'
            ? err({ type: 'WardConflict' })
            : ok('queued');
    }

    return ok(response.payload.remaining === 0 ? 'written' : 'queued');
};

/** Drops a change for the contact the Trezor still holds; when there is none, nothing happens. */
export const discardQueuedContact = async (
    params: ContactWardParams,
): Promise<Result<void, ContactsError>> => {
    const response = await TrezorConnect.wardQueueDeleteEntry(getContactWardEntry(params));

    return response.success ? ok() : err(getContactsErrorFromConnect(response.error));
};

type ContactWarddParams = ContactWardParams & { wardd: WarddSession };

/**
 * Deletes the contact's entry from the WARD; the Trezor holds to confirm. A copy the Trezor keeps
 * for offline use stays until it is replaced: Connect has no call to erase it.
 */
export const deleteContactFromWard = async ({
    wardd,
    ...params
}: ContactWarddParams): Promise<Result<void, ContactsError>> => {
    const response = await TrezorConnect.wardDeleteEntry({ ...getContactWardEntry(params), wardd });

    return response.success ? ok() : err(getContactsErrorFromConnect(response.error));
};

/** Shows the npub on the Trezor with the name its WARD holds for it and how current that is. */
export const showContactOnWard = async ({
    contactsDevice,
    npub,
    wardd,
}: ContactWarddParams): Promise<Result<void, ContactsError>> => {
    const response = await TrezorConnect.wardDisplayAddress({
        device: getConnectDevice(contactsDevice),
        // The Trezor looks the label up under the address it shows, so it must be the identifier.
        address: npub.toLowerCase(),
        app_id: CONTACT_WARD_APP_ID,
        title: DISPLAY_TITLE,
        wardd,
    });

    return response.success ? ok() : err(getContactsErrorFromConnect(response.error));
};
