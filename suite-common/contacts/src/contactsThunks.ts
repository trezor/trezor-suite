import { type DeviceRootState } from '@suite-common/device';
import { type PlatformEncryptionDep } from '@suite-common/platform-encryption';
import {
    type SuiteSyncDataRootState,
    type WithSuiteSyncAndDeviceState,
    type WithSuiteSyncState,
} from '@suite-common/suite-sync';
import TrezorConnect from '@trezor/connect';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import { validateContactName } from './contactName';
import { type ContactsError, getContactsErrorFromConnect } from './contactsErrors';
import {
    type ContactWardStatus,
    type ContactsRootState,
    contactsActions,
    selectContactWardStatus,
    selectContactsIdentityNpub,
} from './contactsSlice';
import {
    CONTACTS_ACTION_PREFIX,
    type ContactsDevice,
    type ContactsStorageDeps,
    ensureContactsStorage,
    findContact,
    getConnectDevice,
    getContactsDevice,
    getContactsWarddSession,
    isSelectedContactsDevice,
} from './contactsThunkHelpers';
import {
    deleteContactFromWard,
    discardQueuedContact,
    flushContactsQueue,
    queueContactName,
    showContactOnWard,
} from './contactsWard';
import { encodeNpub, parseNpub } from './npub';

/** NIP-06: the key the Trezor derives the contact identity (npub) from. */
const IDENTITY_PATH = "m/44'/1237'/0'/0/0";

export type ContactsThunkState = DeviceRootState &
    ContactsRootState &
    SuiteSyncDataRootState &
    WithSuiteSyncState;
export type ContactsThunkDeps = ContactsStorageDeps & WithServices<PlatformEncryptionDep>;

type LoadContactIdentityThunkParams = {
    /** Also show the npub on the Trezor, so a contact can compare it with what they were given. */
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
    const response = await TrezorConnect.nostrGetPublicKey({
        device: getConnectDevice(contactsDevice.payload),
        path: IDENTITY_PATH,
        showOnTrezor: params.showOnTrezor === true,
        __experimental: true,
    });

    if (!response.success) {
        return err(getContactsErrorFromConnect(response.error));
    }

    const npub = encodeNpub(response.payload.pubkey);

    if (!npub.success) {
        return err({ type: 'DeviceFailed', message: 'The Trezor returned no identity key' });
    }

    dispatch(contactsActions.setIdentityNpub({ staticSessionId, npub: npub.payload }));

    return ok(npub.payload);
});

type ContactsDeviceThunkParams = {
    /** The wallet the operation started for; it never switches to another selected wallet. */
    contactsDevice: ContactsDevice;
};

type EnsureContactIdentityThunkState = DeviceRootState & ContactsRootState;

/** The wallet's npub, read from its Trezor (silently) if this session has not yet. */
const ensureContactIdentityThunk = createThunk<
    Result<string, ContactsError>,
    ContactsDeviceThunkParams,
    { state: EnsureContactIdentityThunkState }
>(
    `${CONTACTS_ACTION_PREFIX}/ensureContactIdentityThunk`,
    async ({ contactsDevice }, { dispatch, getState }) => {
        const knownNpub = selectContactsIdentityNpub(getState(), contactsDevice.staticSessionId);

        if (knownNpub !== undefined) {
            return ok(knownNpub);
        }

        const loaded = await dispatch(loadContactIdentityThunk({ contactsDevice })).unwrap();

        return loaded;
    },
);

type WriteContactToWardThunkParams = ContactsDeviceThunkParams & {
    npub: string;
    name: string;
};

type WriteContactToWardThunkState = WithSuiteSyncAndDeviceState;

type WriteContactToWardThunkDeps = WithServices<PlatformEncryptionDep>;

/**
 * The Trezor queues the name for the npub, then wardd publishes the queue to the WARD. The name
 * counts as written only once it is published; until then the Trezor keeps it queued. A publish
 * takes the whole queue, so names queued earlier count as written then too.
 */
const writeContactToWardThunk = createThunk<
    Result<ContactWardStatus, ContactsError>,
    WriteContactToWardThunkParams,
    { state: WriteContactToWardThunkState; extra: WriteContactToWardThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/writeContactToWardThunk`,
    async ({ contactsDevice, npub, name }, { dispatch, getState, extra }) => {
        const { staticSessionId } = contactsDevice;
        const wardd = await getContactsWarddSession({
            getState,
            dispatch,
            platformEncryption: extra.services.platformEncryption,
            staticSessionId,
        });

        // The caller already opened this wallet's Suite Sync, so the Trezor must not be asked
        // about another wallet that got selected while it waited.
        if (!isSelectedContactsDevice(getState(), contactsDevice)) {
            return err({ type: 'WalletChanged' });
        }

        const queued = await queueContactName({ contactsDevice, npub, name });

        if (!queued.success) {
            return queued;
        }

        dispatch(contactsActions.setWardStatus({ staticSessionId, npub, status: 'queued' }));

        // The change is safe in this wallet's queue; the next write publishes it.
        if (!isSelectedContactsDevice(getState(), contactsDevice)) {
            return ok('queued');
        }

        const flushed = await flushContactsQueue({ contactsDevice, wardd });

        // The Trezor keeps the name queued, as the status above says.
        if (!flushed.success) {
            return flushed;
        }

        const status = flushed.payload;

        // The flush also published names queued earlier, e.g. while wardd was down, which
        // would otherwise still say queued.
        if (status === 'written') {
            dispatch(contactsActions.setQueuedWardStatusesWritten({ staticSessionId }));
        }

        dispatch(contactsActions.setWardStatus({ staticSessionId, npub, status }));

        return ok(status);
    },
);

type AddContactThunkParams = {
    /** As typed or pasted. */
    npub: string;
    name: string;
};

type AddContactThunkState = ContactsThunkState;

type AddContactThunkDeps = ContactsThunkDeps;

/**
 * Adds a contact the wallet can pay by name: the Trezor confirms the name for the npub and keeps
 * it in its WARD, then Suite Sync keeps it for every Suite of the wallet.
 *
 * `WardWalletLimit` comes with the contact already added: the Trezor has no WARD place for the
 * wallet, so it keeps the name queued, and Suite Sync keeps the contact as any queued one.
 */
export const addContactThunk = createThunk<
    Result<ContactWardStatus, ContactsError>,
    AddContactThunkParams,
    { state: AddContactThunkState; extra: AddContactThunkDeps }
>(`${CONTACTS_ACTION_PREFIX}/addContactThunk`, async (params, { dispatch, getState, extra }) => {
    const contactsDevice = getContactsDevice(getState());

    if (!contactsDevice.success) {
        return contactsDevice;
    }

    const npub = parseNpub(params.npub);

    if (!npub.success) {
        return err({ type: 'InvalidNpub' });
    }

    const name = validateContactName(params.name);

    if (!name.success) {
        return err({ type: 'InvalidName', reason: name.error });
    }

    const { staticSessionId } = contactsDevice.payload;

    if (findContact(getState(), staticSessionId, npub.payload)) {
        return err({ type: 'DuplicateContact' });
    }

    const ownNpub = await dispatch(
        ensureContactIdentityThunk({ contactsDevice: contactsDevice.payload }),
    ).unwrap();

    if (!ownNpub.success) {
        return ownNpub;
    }

    if (ownNpub.payload === npub.payload) {
        return err({ type: 'OwnNpub' });
    }

    const storage = await ensureContactsStorage(extra, staticSessionId);

    if (!storage.success) {
        return storage;
    }

    const written = await dispatch(
        writeContactToWardThunk({
            contactsDevice: contactsDevice.payload,
            npub: npub.payload,
            name: name.payload,
        }),
    ).unwrap();

    // A Trezor with no WARD place left for the wallet still queued the name, so the contact is
    // kept like any queued one, and the error says why the name stays queued.
    if (!written.success && written.error.type !== 'WardWalletLimit') {
        return written;
    }

    const stored = storage.payload.data.contacts.update({ npub: npub.payload, name: name.payload });

    if (!stored.success) {
        return err({ type: 'SuiteSyncFailed', error: stored.error });
    }

    return written;
});

type ContactThunkParams = {
    npub: string;
};

type RemoveContactThunkState = ContactsThunkState;

type RemoveContactThunkDeps = ContactsThunkDeps;

/**
 * Removes the contact's name from the Trezor, then the contact itself. A change for the contact
 * still in the Trezor's queue, which a later write would publish again, is dropped first. Then the
 * WARD entry is deleted through wardd. The contact stays in Suite Sync unless both succeed, or the
 * Trezor has no WARD place for the wallet and so holds nothing of the contact to delete.
 *
 * Each step the Trezor takes is a hold to confirm, the first only when a change is queued. A name
 * already published stays on the Trezor as its offline copy. The Trezor names a payee only from a
 * session synced through wardd, where the deleted entry reads as absent.
 */
export const removeContactThunk = createThunk<
    Result<void, ContactsError>,
    ContactThunkParams,
    { state: RemoveContactThunkState; extra: RemoveContactThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/removeContactThunk`,
    async ({ npub }, { dispatch, getState, extra }) => {
        const selected = getContactsDevice(getState());

        if (!selected.success) {
            return selected;
        }

        const contactsDevice = selected.payload;
        const { staticSessionId } = contactsDevice;

        if (!findContact(getState(), staticSessionId, npub)) {
            return err({ type: 'UnknownContact' });
        }

        const storage = await ensureContactsStorage(extra, staticSessionId);

        if (!storage.success) {
            return storage;
        }

        const wardd = await getContactsWarddSession({
            getState,
            dispatch,
            platformEncryption: extra.services.platformEncryption,
            staticSessionId,
        });

        if (!isSelectedContactsDevice(getState(), contactsDevice)) {
            return err({ type: 'WalletChanged' });
        }

        const discarded = await discardQueuedContact({ contactsDevice, npub });

        if (!discarded.success) {
            return discarded;
        }

        // Nothing stays queued for the contact, even if the delete below fails. The WARD may
        // still hold a name published earlier, which Suite cannot tell, so 'queued' becomes
        // unknown; a written name stays written until the delete succeeds.
        if (selectContactWardStatus(getState(), staticSessionId, npub) === 'queued') {
            dispatch(contactsActions.setWardStatus({ staticSessionId, npub, status: undefined }));
        }

        if (!isSelectedContactsDevice(getState(), contactsDevice)) {
            return err({ type: 'WalletChanged' });
        }

        const deleted = await deleteContactFromWard({ contactsDevice, npub, wardd });

        // A Trezor with no WARD place for the wallet never published a name of it, and the queued
        // change is gone, so nothing of the contact is left on it. The place is never freed, so
        // the contact could not go otherwise. A name another Trezor of the wallet published stays
        // in the wallet's WARD, but Suite names no payment to a removed contact.
        if (!deleted.success && deleted.error.type !== 'WardWalletLimit') {
            return deleted;
        }

        dispatch(contactsActions.setWardStatus({ staticSessionId, npub, status: undefined }));
        const stored = storage.payload.data.contacts.update({ npub, isDeleted: true });

        if (!stored.success) {
            return err({ type: 'SuiteSyncFailed', error: stored.error });
        }

        return ok();
    },
);

type WriteContactToTrezorThunkState = ContactsThunkState;

type WriteContactToTrezorThunkDeps = WriteContactToWardThunkDeps;

/**
 * Writes a contact's name to the Trezor again, e.g. after its WARD was reset or to publish a
 * queued change; the contact itself stays as it is in Suite Sync.
 */
export const writeContactToTrezorThunk = createThunk<
    Result<ContactWardStatus, ContactsError>,
    ContactThunkParams,
    { state: WriteContactToTrezorThunkState; extra: WriteContactToTrezorThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/writeContactToTrezorThunk`,
    async ({ npub }, { dispatch, getState }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const contact = findContact(getState(), contactsDevice.payload.staticSessionId, npub);

        if (!contact) {
            return err({ type: 'UnknownContact' });
        }

        const written = await dispatch(
            writeContactToWardThunk({
                contactsDevice: contactsDevice.payload,
                npub,
                name: contact.name,
            }),
        ).unwrap();

        return written;
    },
);

type ShowContactOnTrezorThunkState = WithSuiteSyncAndDeviceState;

type ShowContactOnTrezorThunkDeps = WithServices<PlatformEncryptionDep>;

/**
 * Shows the contact's npub on the Trezor together with the name its WARD holds for it. The
 * session is synced through wardd first, so the Trezor can say the name is current; without
 * wardd it shows its own copy and says how old it may be.
 */
export const showContactOnTrezorThunk = createThunk<
    Result<void, ContactsError>,
    ContactThunkParams,
    { state: ShowContactOnTrezorThunkState; extra: ShowContactOnTrezorThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/showContactOnTrezorThunk`,
    async ({ npub }, { dispatch, getState, extra }) => {
        const selected = getContactsDevice(getState());

        if (!selected.success) {
            return selected;
        }

        const contactsDevice = selected.payload;
        const wardd = await getContactsWarddSession({
            getState,
            dispatch,
            platformEncryption: extra.services.platformEncryption,
            staticSessionId: contactsDevice.staticSessionId,
        });

        if (!isSelectedContactsDevice(getState(), contactsDevice)) {
            return err({ type: 'WalletChanged' });
        }

        const shown = await showContactOnWard({ contactsDevice, npub, wardd });

        return shown;
    },
);
