import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { type SuiteSyncDataRootState, selectSuiteSyncContacts } from '@suite-common/suite-sync';
import { type SuiteSyncStorage } from '@suite-common/suite-sync-storage';
import { type EnsureWalletSuiteSyncOnDep } from '@suite-common/suite-sync-types';
import { type AcquiredDevice, type TrezorDevice } from '@suite-common/suite-types';
import { type StaticSessionId } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';
import { type WithServices } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import { type ContactAddressShare } from './contactAttestation';
import { CONTACTS_SLIP44S } from './contactPayments';
import { type ContactsError } from './contactsErrors';

export const CONTACTS_ACTION_PREFIX = '@suite-common/contacts';

export const getNowSeconds = () => Math.floor(Date.now() / 1000);

export type ContactsDevice = {
    device: AcquiredDevice;
    staticSessionId: StaticSessionId;
};

/**
 * The selected wallet, whose contacts a change is for. Every wallet has contacts of its own, the
 * standard wallet and each passphrase wallet alike: its Suite Sync keeps them, and only its own
 * Trezor wallet can authorize their names.
 */
export const getContactsDevice = (
    state: DeviceRootState,
): Result<ContactsDevice, ContactsError> => {
    const device = selectSelectedDevice(state);
    const staticSessionId = device?.state?.staticSessionId;

    if (device?.type !== 'acquired' || !device.connected || staticSessionId === undefined) {
        return err({ type: 'NoDevice' });
    }

    return ok({ device, staticSessionId });
};

/**
 * Whether the Trezor takes the experimental messages contacts need, such as the authorization of
 * a contact's name. The firmware refuses them until the Trezor's experimental features are on, and
 * with them an output that carries a contact's name, so Suite signs no payment to a contact then.
 */
export const isContactsExperimentalFeaturesOn = (device: TrezorDevice | undefined) =>
    device?.features?.experimental_features === true;

export const selectIsContactsExperimentalFeaturesOn = (state: DeviceRootState) =>
    isContactsExperimentalFeaturesOn(selectSelectedDevice(state));

/**
 * Whether the wallet a change started for is still the selected one. The Trezor authorizes a
 * contact's name with a key of the wallet, and the wallet's Suite Sync keeps the authorization,
 * so both must be the same wallet's.
 */
export const isSelectedContactsDevice = (
    state: DeviceRootState,
    { staticSessionId }: ContactsDevice,
) => {
    const selected = getContactsDevice(state);

    return selected.success && selected.payload.staticSessionId === staticSessionId;
};

// The validated device state pins every call to the wallet the change started for: Connect refuses
// to run it on another wallet the Trezor may have open meanwhile.
export const getConnectDevice = ({ device }: ContactsDevice) => ({
    path: device.path,
    instance: device.instance,
    state: device.state,
    useEmptyPassphrase: device.useEmptyPassphrase,
});

export const findContact = (
    state: SuiteSyncDataRootState,
    staticSessionId: StaticSessionId,
    contactId: string,
) =>
    selectSuiteSyncContacts(state, parseStaticSessionId(staticSessionId).walletDescriptor).find(
        contact => contact.contactId === contactId,
    );

export type ContactsStorageDeps = WithServices<{ suiteSync: EnsureWalletSuiteSyncOnDep }>;

export const ensureContactsStorage = async (
    extra: ContactsStorageDeps,
    staticSessionId: StaticSessionId,
): Promise<Result<SuiteSyncStorage, ContactsError>> => {
    const storage = await extra.services.suiteSync.ensureWalletSuiteSyncOn({
        deviceStaticSessionId: staticSessionId,
        isWriteMode: true,
    });

    return storage.success ? storage : err({ type: 'SuiteSyncFailed', error: storage.error });
};

/**
 * Keeps an address the contact's Trezor attested, for the wallet to pay the contact by name. No
 * paid flag: this Suite may not see yet that the address was paid, and the table never turns a
 * paid address back into an unpaid one.
 */
export const storeContactAddress = (
    storage: SuiteSyncStorage,
    { contactId, slip44, address, signature }: ContactAddressShare,
): Result<void, ContactsError> => {
    if (!CONTACTS_SLIP44S.includes(slip44)) {
        return err({ type: 'UnsupportedNetwork' });
    }

    const stored = storage.data.contactAddresses.update({ contactId, slip44, address, signature });

    return stored.success ? ok() : err({ type: 'SuiteSyncFailed', error: stored.error });
};
