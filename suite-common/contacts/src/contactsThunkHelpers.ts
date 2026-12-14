import { type Dispatch } from '@reduxjs/toolkit';

import {
    type DeviceRootState,
    selectDeviceByStaticSessionId,
    selectSelectedDevice,
} from '@suite-common/device';
import { type PlatformEncryptionDep } from '@suite-common/platform-encryption';
import {
    type SuiteSyncDataRootState,
    type WithSuiteSyncAndDeviceState,
    createLoadSuiteSyncOwnerFromState,
    selectSuiteSyncContacts,
    selectSuiteSyncOwnerForDeviceStaticId,
    selectWalletById,
} from '@suite-common/suite-sync';
import { type SuiteSyncStorage } from '@suite-common/suite-sync-storage';
import { type EnsureWalletSuiteSyncOnDep } from '@suite-common/suite-sync-types';
import { type AcquiredDevice, type TrezorDevice } from '@suite-common/suite-types';
import { type StaticSessionId, type WarddSession } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';
import { type WithServices } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import { type ContactsError } from './contactsErrors';

export const CONTACTS_ACTION_PREFIX = '@suite-common/contacts';

/** NIP-06: the key the Trezor derives the contact identity (npub) from. */
export const CONTACTS_IDENTITY_PATH = "m/44'/1237'/0'/0/0";

export const getNowSeconds = () => Math.floor(Date.now() / 1000);

export type ContactsDevice = {
    device: AcquiredDevice;
    staticSessionId: StaticSessionId;
};

/**
 * The selected wallet, whose contacts a change is for. Every wallet has contacts of its own, the
 * standard wallet and each passphrase wallet alike: its Suite Sync keeps them, and its own WARD on
 * the Trezor holds their names.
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
 * Whether the Trezor takes WARD messages, where it keeps the contacts' names. They are
 * experimental, as is DisplayAddress, and the firmware refuses them until the Trezor's
 * experimental features are on. Without them a payment to a contact still goes through, and the
 * Trezor shows the bare address.
 */
export const isContactsWardEnabled = (device: TrezorDevice | undefined) =>
    device?.features?.experimental_features === true;

export const selectIsContactsWardEnabled = (state: DeviceRootState) =>
    isContactsWardEnabled(selectSelectedDevice(state));

/**
 * Whether the wallet is a passphrase wallet that never had a contact. Its first contact takes one
 * of the eight places its Trezor keeps contacts for, and the wallet keeps that place for good, so a
 * mistyped passphrase would use one up.
 */
export const selectIsPassphraseWalletBeforeFirstContact = (
    state: DeviceRootState & SuiteSyncDataRootState,
    staticSessionId: StaticSessionId,
) => {
    // Not the instance number: a standard wallet added after a passphrase wallet gets instance 2.
    const isPassphraseWallet =
        selectDeviceByStaticSessionId(state, staticSessionId)?.useEmptyPassphrase === false;
    const { walletDescriptor } = parseStaticSessionId(staticSessionId);
    // Removed contacts count too: their rows stay, and so does the wallet's place.
    const contacts = selectWalletById(state, walletDescriptor)?.contacts ?? {};

    return isPassphraseWallet && Object.keys(contacts).length === 0;
};

/**
 * Whether the wallet a change started for is still the selected one. Contact changes go to the
 * Trezor's WARD and to the wallet's Suite Sync, and both must be the same wallet's.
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
    npub: string,
) =>
    selectSuiteSyncContacts(state, parseStaticSessionId(staticSessionId).walletDescriptor).find(
        contact => contact.npub === npub,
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

export type GetContactsWarddSessionParams = {
    getState: () => WithSuiteSyncAndDeviceState;
    dispatch: Dispatch;
    staticSessionId: StaticSessionId;
} & PlatformEncryptionDep;

/**
 * The wardd session for one of the wallet's WARD calls. wardd opens the wallet's WARD under a
 * child of its Evolu node, which is the wallet's Suite Sync owner secret, and refuses to open a
 * store without it. Without a cached owner the session goes without, and there is no fallback
 * (such as `proof_of_delegated_identity`): wardd then refuses, so a write stays queued on the
 * Trezor and signing shows bare addresses. The token is left empty for the desktop main process
 * to fill in.
 *
 * The result holds the owner secret: pass it straight to Connect, never through an action, a log
 * or an error.
 */
export const getContactsWarddSession = async ({
    getState,
    dispatch,
    platformEncryption,
    staticSessionId,
}: GetContactsWarddSessionParams): Promise<WarddSession> => {
    const loadSuiteSyncOwnerFromState = createLoadSuiteSyncOwnerFromState({
        dispatch,
        platformEncryption,
        getDeviceSuiteSyncOwner: deviceStaticId =>
            selectSuiteSyncOwnerForDeviceStaticId(getState(), deviceStaticId),
    });
    const owner = await loadSuiteSyncOwnerFromState({ deviceStaticId: staticSessionId });

    return owner ? { token: '', evoluNode: owner.ownerSecret } : { token: '' };
};
