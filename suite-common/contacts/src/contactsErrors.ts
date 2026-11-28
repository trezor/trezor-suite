import { type SuiteSyncUpdateError } from '@suite-common/suite-sync-storage';
import { type EnsureWalletSuiteSyncOnErrors } from '@suite-common/suite-sync-types';
import { type ERRORS } from '@trezor/connect';

import { type ContactAddressShareError } from './contactAddressShare';
import { type ContactNameError } from './contactName';

export type ContactsError =
    | { type: 'NoDevice' }
    | { type: 'PassphraseWallet' }
    | { type: 'InvalidNpub' }
    | { type: 'OwnNpub' }
    | { type: 'DuplicateContact' }
    | { type: 'UnknownContact' }
    | { type: 'InvalidName'; reason: ContactNameError }
    | { type: 'Cancelled' }
    /** Another wallet was selected while the change waited, so the Trezor was not asked. */
    | { type: 'WalletChanged' }
    /** Another host changed the WARD first; the Trezor dropped this change. */
    | { type: 'WardConflict' }
    /** wardd refused or is not reachable; `message` is its own. */
    | { type: 'WardFailed'; message: string }
    | { type: 'DeviceFailed'; message: string }
    | { type: 'SuiteSyncFailed'; error: EnsureWalletSuiteSyncOnErrors | SuiteSyncUpdateError }
    | { type: 'InvalidAddressShare'; reason: ContactAddressShareError | 'UnsupportedNetwork' }
    /** The pasted address is attested by someone else than this contact. */
    | { type: 'OtherContactAddress' }
    /** The wallet already paid the contact address; every payment goes to a new one. */
    | { type: 'ContactAddressPaid' }
    | { type: 'UnsupportedAccount' }
    /** Sharing needs a remembered wallet, so Suite never hands out one address twice. */
    | { type: 'WalletNotRemembered' }
    | { type: 'NoFreshAddress' }
    /** The Trezor showed the address but did not attest it. */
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

export const getContactsErrorFromConnect = ({
    message,
    code,
}: ERRORS.SerializedError): ContactsError => {
    if (CANCEL_CODES.includes(code)) {
        return { type: 'Cancelled' };
    }

    if (isWarddFailure(message)) {
        return { type: 'WardFailed', message };
    }

    return { type: 'DeviceFailed', message };
};
