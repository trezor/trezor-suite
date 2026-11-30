import { type SignError, type VerifyError } from '@trezor/network-module-suite-common-types';

// Form error of a verification that did not succeed: the device rejected the signature for the
// address and message, or could not verify it.
export const VERIFICATION_FAILED = 'verificationFailed';

/** Thrown by a network's submit, so the form does not count a failed signing or verification. */
export class SignVerifySubmitError extends Error {
    constructor(readonly type: SignError['type'] | VerifyError['type']) {
        super(type);
    }
}
