import { type DeviceRootState, selectIsDeviceRemembered } from '@suite-common/device';
import {
    type ReceiveRootState,
    receiveActions,
    selectCurrentFreshAddress,
    selectTouchedAddresses,
} from '@suite-common/receive';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey, type ReceiveInfo } from '@suite-common/wallet-types';
import TrezorConnect from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { createThunk } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import { type ContactAddressShare, verifyContactAttestation } from './contactAttestation';
import { encodeContactId } from './contactId';
import { getContactsSlip44 } from './contactPayments';
import { type ContactsError, getContactsErrorFromConnect } from './contactsErrors';
import { type ContactsRootState, selectContactsIdentityContactId } from './contactsSlice';
import {
    CONTACTS_ACTION_PREFIX,
    getConnectDevice,
    getContactsDevice,
} from './contactsThunkHelpers';

// What the Receive tab keeps from offering again: the addresses it handed out and the one it shows.
const getReceiveReservedAddresses = (state: ReceiveRootState, accountKey: AccountKey) => {
    const currentFreshAddress = selectCurrentFreshAddress(state, accountKey);
    const reserved = selectTouchedAddresses(state, accountKey).map(({ address }) => address);

    return new Set(currentFreshAddress ? [...reserved, currentFreshAddress.address] : reserved);
};

type AttestContactAddressThunkParams = {
    accountKey: AccountKey;
    address: ReceiveInfo;
};

export type AttestContactAddressThunkState = DeviceRootState &
    AccountsRootState &
    ContactsRootState &
    ReceiveRootState;

/**
 * Has the Trezor attest a receive address with the wallet's contact identity, silently: nothing
 * is shown, so nothing asks the user. Once attested, the address counts as handed out, so it is
 * not offered again.
 */
export const attestContactAddressThunk = createThunk<
    Result<ContactAddressShare, ContactsError>,
    AttestContactAddressThunkParams,
    { state: AttestContactAddressThunkState }
>(
    `${CONTACTS_ACTION_PREFIX}/attestContactAddressThunk`,
    async ({ accountKey, address: { path, address } }, { dispatch, getState }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;

        // Suite keeps the addresses it handed out only for a remembered wallet.
        if (!selectIsDeviceRemembered(getState())) {
            return err({ type: 'WalletNotRemembered' });
        }

        const account = selectAccountByKey(getState(), accountKey);
        const slip44 = account ? getContactsSlip44(account) : undefined;

        if (!account || slip44 === undefined || account.deviceState !== staticSessionId) {
            return err({ type: 'UnsupportedAccount' });
        }

        const response = await TrezorConnect.getAddress({
            device: getConnectDevice(contactsDevice.payload),
            path,
            coin: asCoinSymbol(account.symbol),
            unlockPath: account.unlockPath,
            showOnTrezor: false,
            contactAttestation: true,
        });

        if (!response.success) {
            return err(getContactsErrorFromConnect(response.error));
        }

        // Connect compares the address only when the Trezor shows it.
        if (response.payload.address !== address) {
            return err({ type: 'DeviceFailed', message: 'The Trezor returned another address' });
        }

        const { contact } = response.payload;

        // Older firmware attests only what it shows, and none attests beyond its index limit.
        if (contact === undefined) {
            return err({ type: 'NotAttested' });
        }

        const { pubkey, signature } = contact;
        const attestation = { pubkey, slip44, address, signature };
        const contactId = encodeContactId(pubkey);

        if (!contactId.success || !verifyContactAttestation(attestation)) {
            return err({ type: 'NotAttested' });
        }

        const identityContactId = selectContactsIdentityContactId(getState(), staticSessionId);

        // Stored signatures go out again only if the wallet's identity made them.
        if (identityContactId !== undefined && identityContactId !== contactId.payload) {
            return err({ type: 'DeviceFailed', message: 'The Trezor signed for another identity' });
        }

        // The Receive tab may have offered it while the Trezor attested it ("Reveal next" or
        // opening the tab), so a payer may get it too.
        if (getReceiveReservedAddresses(getState(), accountKey).has(address)) {
            return err({ type: 'AccountNotReady' });
        }

        dispatch(receiveActions.touchAddress({ accountKey, path, address }));

        return ok({ ...attestation, contactId: contactId.payload });
    },
);
