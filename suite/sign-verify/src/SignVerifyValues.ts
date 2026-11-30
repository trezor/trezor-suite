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

// Root error type of a submit the device rejected: the signature does not match the address and message.
export const VERIFICATION_FAILED = 'verificationFailed';
