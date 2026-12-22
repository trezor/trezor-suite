import { type DeviceRootState } from '@suite-common/device';
import { type SuiteSyncDataRootState } from '@suite-common/suite-sync';
import TrezorConnect from '@trezor/connect';
import { createThunk } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import { parseContactCard } from './contactCard';
import { decodeContactId, encodeContactId } from './contactId';
import { validateContactName } from './contactName';
import {
    type ContactsError,
    getContactsErrorFromConnect,
    getContactsExperimentalErrorFromConnect,
} from './contactsErrors';
import {
    type ContactsRootState,
    contactsActions,
    selectContactsIdentityContactId,
} from './contactsSlice';
import {
    CONTACTS_ACTION_PREFIX,
    type ContactsDevice,
    type ContactsStorageDeps,
    ensureContactsStorage,
    findContact,
    getConnectDevice,
    getContactsDevice,
    isContactsExperimentalFeaturesOn,
    isSelectedContactsDevice,
    storeContactAddress,
} from './contactsThunkHelpers';

export type ContactsThunkState = DeviceRootState & ContactsRootState & SuiteSyncDataRootState;
export type ContactsThunkDeps = ContactsStorageDeps;

type LoadContactIdentityThunkParams = {
    /** Also show the contact ID on the Trezor, so a contact can compare it with what they were given. */
    showOnTrezor?: boolean;
    /** The wallet to read; the selected one by default. */
    contactsDevice?: ContactsDevice;
};

type LoadContactIdentityThunkState = DeviceRootState;

export const loadContactIdentityThunk = createThunk<
    Result<string, ContactsError>,
    LoadContactIdentityThunkParams,
    { state: LoadContactIdentityThunkState }
>(`${CONTACTS_ACTION_PREFIX}/loadContactIdentityThunk`, async (params, { dispatch, getState }) => {
    const contactsDevice = params.contactsDevice
        ? ok(params.contactsDevice)
        : getContactsDevice(getState());

    if (!contactsDevice.success) {
        return contactsDevice;
    }

    const { staticSessionId } = contactsDevice.payload;
    const response = await TrezorConnect.contactGetIdentity({
        device: getConnectDevice(contactsDevice.payload),
        showOnTrezor: params.showOnTrezor === true,
        __experimental: true,
    });

    if (!response.success) {
        return err(getContactsErrorFromConnect(response.error));
    }

    const contactId = encodeContactId(response.payload.pubkey);

    if (!contactId.success) {
        return err({ type: 'DeviceFailed', message: 'The Trezor returned no identity key' });
    }

    dispatch(
        contactsActions.setIdentityContactId({ staticSessionId, contactId: contactId.payload }),
    );

    return ok(contactId.payload);
});

type ContactsDeviceThunkParams = {
    /** The wallet the operation started for; it never switches to another selected wallet. */
    contactsDevice: ContactsDevice;
};

export type EnsureContactIdentityThunkState = DeviceRootState & ContactsRootState;

/** The wallet's contact ID, read from its Trezor (silently) if this session has not yet. */
export const ensureContactIdentityThunk = createThunk<
    Result<string, ContactsError>,
    ContactsDeviceThunkParams,
    { state: EnsureContactIdentityThunkState }
>(
    `${CONTACTS_ACTION_PREFIX}/ensureContactIdentityThunk`,
    async ({ contactsDevice }, { dispatch, getState }) => {
        const knownContactId = selectContactsIdentityContactId(
            getState(),
            contactsDevice.staticSessionId,
        );

        if (knownContactId !== undefined) {
            return ok(knownContactId);
        }

        const loaded = await dispatch(loadContactIdentityThunk({ contactsDevice })).unwrap();

        return loaded;
    },
);

type AuthorizeContactNameThunkParams = ContactsDeviceThunkParams & {
    contactId: string;
    name: string;
};

type AuthorizeContactNameThunkState = DeviceRootState;

/**
 * The Trezor shows the name and the contact ID and, once the user confirms, returns the code that binds
 * the two for the wallet. Signing names the contact only for an output that carries the code.
 */
const authorizeContactNameThunk = createThunk<
    Result<string, ContactsError>,
    AuthorizeContactNameThunkParams,
    { state: AuthorizeContactNameThunkState }
>(
    `${CONTACTS_ACTION_PREFIX}/authorizeContactNameThunk`,
    async ({ contactsDevice, contactId, name }, { getState }) => {
        const pubkey = decodeContactId(contactId);

        if (!pubkey.success) {
            return err({ type: 'InvalidContactId' });
        }

        // The caller already opened this wallet's Suite Sync, so the Trezor must not be asked
        // about another wallet that got selected while it waited.
        if (!isSelectedContactsDevice(getState(), contactsDevice)) {
            return err({ type: 'WalletChanged' });
        }

        const response = await TrezorConnect.contactAuthorize({
            device: getConnectDevice(contactsDevice),
            pubkey: pubkey.payload,
            name,
            __experimental: true,
        });

        if (!response.success) {
            return err(
                getContactsExperimentalErrorFromConnect(
                    response.error,
                    isContactsExperimentalFeaturesOn(contactsDevice.device),
                ),
            );
        }

        return ok(response.payload.mac);
    },
);

type AddContactThunkParams = {
    /** A contact ID or a payment card, as typed, pasted or scanned. */
    card: string;
    name: string;
};

type AddContactThunkState = ContactsThunkState;

type AddContactThunkDeps = ContactsThunkDeps;

/**
 * Adds a contact the wallet can pay by name: the Trezor confirms the name for the contact ID and
 * authorizes it, then Suite Sync keeps the contact and the authorization for every Suite of the
 * wallet. The address on a payment card is kept with the contact, also for a contact the wallet
 * already has, without asking the Trezor again.
 */
export const addContactThunk = createThunk<
    Result<void, ContactsError>,
    AddContactThunkParams,
    { state: AddContactThunkState; extra: AddContactThunkDeps }
>(`${CONTACTS_ACTION_PREFIX}/addContactThunk`, async (params, { dispatch, getState, extra }) => {
    const contactsDevice = getContactsDevice(getState());

    if (!contactsDevice.success) {
        return contactsDevice;
    }

    const card = parseContactCard(params.card);

    if (!card.success) {
        return err({ type: 'InvalidContactId' });
    }

    const { contactId, share } = card.payload;
    const { staticSessionId } = contactsDevice.payload;

    if (findContact(getState(), staticSessionId, contactId)) {
        if (!share) {
            return err({ type: 'DuplicateContact' });
        }

        const storage = await ensureContactsStorage(extra, staticSessionId);

        return storage.success ? storeContactAddress(storage.payload, share) : storage;
    }

    const name = validateContactName(params.name);

    if (!name.success) {
        return err({ type: 'InvalidName', reason: name.error });
    }

    const ownContactId = await dispatch(
        ensureContactIdentityThunk({ contactsDevice: contactsDevice.payload }),
    ).unwrap();

    if (!ownContactId.success) {
        return ownContactId;
    }

    if (ownContactId.payload === contactId) {
        return err({ type: 'OwnContactId' });
    }

    const storage = await ensureContactsStorage(extra, staticSessionId);

    if (!storage.success) {
        return storage;
    }

    const mac = await dispatch(
        authorizeContactNameThunk({
            contactsDevice: contactsDevice.payload,
            contactId,
            name: name.payload,
        }),
    ).unwrap();

    if (!mac.success) {
        return mac;
    }

    const stored = storage.payload.data.contacts.update({
        contactId,
        name: name.payload,
        mac: mac.payload,
    });

    if (!stored.success) {
        return err({ type: 'SuiteSyncFailed', error: stored.error });
    }

    return share ? storeContactAddress(storage.payload, share) : ok();
});

type ContactThunkParams = {
    contactId: string;
};

type RemoveContactThunkState = ContactsThunkState;

type RemoveContactThunkDeps = ContactsThunkDeps;

/**
 * Removes the contact from the wallet's Suite Sync. The Trezor keeps nothing of it, and the code
 * of its name cannot be revoked: it is gone with the contact's row, and Suite names no payment to
 * a removed contact.
 */
export const removeContactThunk = createThunk<
    Result<void, ContactsError>,
    ContactThunkParams,
    { state: RemoveContactThunkState; extra: RemoveContactThunkDeps }
>(`${CONTACTS_ACTION_PREFIX}/removeContactThunk`, async ({ contactId }, { getState, extra }) => {
    const contactsDevice = getContactsDevice(getState());

    if (!contactsDevice.success) {
        return contactsDevice;
    }

    const { staticSessionId } = contactsDevice.payload;

    if (!findContact(getState(), staticSessionId, contactId)) {
        return err({ type: 'UnknownContact' });
    }

    const storage = await ensureContactsStorage(extra, staticSessionId);

    if (!storage.success) {
        return storage;
    }

    const stored = storage.payload.data.contacts.update({ contactId, isDeleted: true });

    return stored.success ? ok() : err({ type: 'SuiteSyncFailed', error: stored.error });
});

type ShowContactOnTrezorThunkState = ContactsThunkState;

type ShowContactOnTrezorThunkDeps = ContactsThunkDeps;

/**
 * Shows the contact's name and contact ID on the Trezor, which authorizes the name again. A contact
 * whose code is missing or does not match, e.g. one added by another passphrase wallet, gets the
 * new code in Suite Sync, so the wallet can pay it by name.
 */
export const showContactOnTrezorThunk = createThunk<
    Result<void, ContactsError>,
    ContactThunkParams,
    { state: ShowContactOnTrezorThunkState; extra: ShowContactOnTrezorThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/showContactOnTrezorThunk`,
    async ({ contactId }, { dispatch, getState, extra }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;
        const contact = findContact(getState(), staticSessionId, contactId);

        if (!contact) {
            return err({ type: 'UnknownContact' });
        }

        const storage = await ensureContactsStorage(extra, staticSessionId);

        if (!storage.success) {
            return storage;
        }

        const mac = await dispatch(
            authorizeContactNameThunk({
                contactsDevice: contactsDevice.payload,
                contactId,
                name: contact.name,
            }),
        ).unwrap();

        if (!mac.success) {
            return mac;
        }

        if (mac.payload === contact.mac) {
            return ok();
        }

        const stored = storage.payload.data.contacts.update({ ...contact, mac: mac.payload });

        return stored.success ? ok() : err({ type: 'SuiteSyncFailed', error: stored.error });
    },
);
