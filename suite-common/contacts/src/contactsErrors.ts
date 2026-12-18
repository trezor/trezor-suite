import { type SuiteSyncUpdateError } from '@suite-common/suite-sync-storage';
import { type EnsureWalletSuiteSyncOnErrors } from '@suite-common/suite-sync-types';
import { type ERRORS } from '@trezor/connect';

import { type ContactNameError } from './contactName';

export type ContactsError =
    | { type: 'NoDevice' }
    | { type: 'InvalidContactId' }
    | { type: 'OwnContactId' }
    | { type: 'DuplicateContact' }
    | { type: 'UnknownContact' }
    | { type: 'InvalidName'; reason: ContactNameError }
    | { type: 'Cancelled' }
    /** Another wallet was selected while the change waited, so the Trezor was not asked. */
    | { type: 'WalletChanged' }
    /** The Trezor refused an experimental message: its experimental features are off. */
    | { type: 'ExperimentalFeaturesOff' }
    | { type: 'DeviceFailed'; message: string }
    | { type: 'SuiteSyncFailed'; error: EnsureWalletSuiteSyncOnErrors | SuiteSyncUpdateError }
    /** An address of a network contacts do not support. */
    | { type: 'UnsupportedNetwork' }
    /**
     * The Trezor would show a payment to a contact address without the contact's name: the name
     * is not authorized for the signing wallet, or the address's attestation is not valid.
     */
    | { type: 'ContactNameNotShown' }
    | { type: 'UnsupportedAccount' }
    /**
     * The account, its discovery or the wallet's issued addresses are still loading, or the Receive
     * tab took an address while the Trezor attested it.
     */
    | { type: 'AccountNotReady' }
    /** Sharing needs a remembered wallet, so Suite never hands out one address twice. */
    | { type: 'WalletNotRemembered' }
    | { type: 'NoFreshAddress' }
    /** The Trezor did not attest the address: its firmware attests none silently, or none at that index. */
    | { type: 'NotAttested' }
    /** The wallet's inbox on the relays is not open. */
    | { type: 'MessagingUnavailable' }
    /** Contacts cannot reply before the wallet's identity attested its hot key. */
    | { type: 'HotKeyNotPublished' }
    /** The contact's identity attested no hot key on the relays, so nothing can reach them. */
    | { type: 'ContactNotReachable' }
    /** No relay took the message. */
    | { type: 'MessageNotDelivered' };

/** Why a transaction that pays a contact address is not signed. */
export type ContactPaymentError = Extract<
    ContactsError,
    { type: 'ContactNameNotShown' | 'ExperimentalFeaturesOff' }
>;

const CANCEL_CODES: ERRORS.ErrorCode[] = [
    'Failure_ActionCancelled',
    'Failure_PinCancelled',
    'Method_Cancel',
];

export const getContactsErrorFromConnect = ({
    message,
    code,
}: ERRORS.SerializedError): ContactsError => {
    if (CANCEL_CODES.includes(code)) {
        return { type: 'Cancelled' };
    }

    return { type: 'DeviceFailed', message };
};

// The firmware answers an experimental message it may not take as one it cannot decode. Only its
// debug builds add why.
const isUndecodedMessage = ({ code, message }: ERRORS.SerializedError) =>
    code === 'Failure_DataError' && message.startsWith('Failed to decode message');

/**
 * The error of an experimental call, such as the authorization of a contact's name. A malformed
 * message gets the same refusal, so it counts as the experimental one only on a Trezor whose
 * experimental features are off.
 */
export const getContactsExperimentalErrorFromConnect = (
    error: ERRORS.SerializedError,
    isExperimentalFeaturesOn: boolean,
): ContactsError =>
    !isExperimentalFeaturesOn && isUndecodedMessage(error)
        ? { type: 'ExperimentalFeaturesOff' }
        : getContactsErrorFromConnect(error);
