import { type SuiteSyncUpdateError } from '@suite-common/suite-sync-storage';
import { type EnsureWalletSuiteSyncOnErrors } from '@suite-common/suite-sync-types';
import { type ERRORS } from '@trezor/connect';

import { type ContactAddressShareError } from './contactAddressShare';
import { type ContactNameError } from './contactName';

export type ContactsError =
    | { type: 'NoDevice' }
    | { type: 'InvalidNpub' }
    | { type: 'OwnNpub' }
    | { type: 'DuplicateContact' }
    | { type: 'UnknownContact' }
    | { type: 'InvalidName'; reason: ContactNameError }
    | { type: 'Cancelled' }
    /** Another wallet was selected while the change waited, so the Trezor was not asked. */
    | { type: 'WalletChanged' }
    /**
     * The Trezor refused a WARD message: WARD's messages are experimental, and its experimental
     * features are off.
     */
    | { type: 'ExperimentalFeaturesOff' }
    /**
     * The Trezor has no WARD place left for the wallet: its eight belong to other wallets and are
     * never freed. Nothing of the wallet gets published, so its changes stay queued on the Trezor.
     */
    | { type: 'WardWalletLimit' }
    /**
     * wardd refused or is not reachable. Only its code is kept: the message may name the socket
     * path, and with it the user's home directory.
     */
    | { type: 'WardFailed'; code?: string }
    | { type: 'DeviceFailed'; message: string }
    | { type: 'SuiteSyncFailed'; error: EnsureWalletSuiteSyncOnErrors | SuiteSyncUpdateError }
    | { type: 'InvalidAddressShare'; reason: ContactAddressShareError | 'UnsupportedNetwork' }
    /** The pasted address is attested by someone else than this contact. */
    | { type: 'OtherContactAddress' }
    /** The wallet already paid the contact address; every payment goes to a new one. */
    | { type: 'ContactAddressPaid' }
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

const CANCEL_CODES: ERRORS.ErrorCode[] = [
    'Failure_ActionCancelled',
    'Failure_PinCancelled',
    'Method_Cancel',
];

// Connect reports wardd's refusals, and its own failures to reach wardd, as `wardd <code>: …`.
const WARDD_ERROR = /^wardd ([a-z_]+):/;

/** wardd's error code (`wm_conflict`, `unreachable`, …) in a Connect error message, if any. */
export const getWarddErrorCode = (message: string) => WARDD_ERROR.exec(message)?.[1];

// Anything else Connect says about wardd still names it at the start.
const isWarddFailure = (message: string) => /^wardd\b/.test(message);

// How the Trezor refuses a wallet's WARD head when its eight places belong to other wallets. Only
// its text tells; wardd passes it on as `device_failure`, or inside a refusal it reports as a fork.
const WARD_WALLET_LIMIT = /\bWARD: no root slot for this wallet\b/;

export const getContactsErrorFromConnect = ({
    message,
    code,
}: ERRORS.SerializedError): ContactsError => {
    if (CANCEL_CODES.includes(code)) {
        return { type: 'Cancelled' };
    }

    if (WARD_WALLET_LIMIT.test(message)) {
        return { type: 'WardWalletLimit' };
    }

    if (isWarddFailure(message)) {
        return { type: 'WardFailed', code: getWarddErrorCode(message) };
    }

    return { type: 'DeviceFailed', message };
};

// The firmware answers an experimental message it may not take, which every WARD message and
// DisplayAddress is, as one it cannot decode. Only its debug builds add why.
const isUndecodedMessage = ({ code, message }: ERRORS.SerializedError) =>
    code === 'Failure_DataError' && message.startsWith('Failed to decode message');

/**
 * The error of a WARD call. A malformed message gets the same refusal, so it counts as the
 * experimental one only on a Trezor whose experimental features are off.
 */
export const getContactsWardErrorFromConnect = (
    error: ERRORS.SerializedError,
    isWardEnabled: boolean,
): ContactsError =>
    !isWardEnabled && isUndecodedMessage(error)
        ? { type: 'ExperimentalFeaturesOff' }
        : getContactsErrorFromConnect(error);
