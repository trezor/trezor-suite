export type SignVerifyValues = {
    path: string;
    address: string;
    message: string;
    hex: boolean;
    signature: string;
    pubKey: string;
    format: string;
};

export const EMPTY_VALUES: SignVerifyValues = {
    path: '',
    address: '',
    message: '',
    hex: false,
    signature: '',
    pubKey: '',
    format: '',
};

// Root error type of a verification that did not succeed: the device rejected the signature for the
// address and message, or could not verify it.
export const VERIFICATION_FAILED = 'verificationFailed';
