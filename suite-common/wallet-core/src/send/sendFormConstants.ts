export const SEND_MODULE_PREFIX = '@common/wallet-core/send';

export const SIGNING_CANCELLED = {
    error: 'sign-transaction-failed',
    errorCode: 'Method_Cancel',
    message: 'tx-cancelled',
} as const;

// SLIP-24 payment request review screens (provider + trade details) are emitted by firmware as
// ButtonRequest_Other with these names. Unlike ConfirmOutput/SignTx they are not counted by default,
// so on bitcoin-like networks the review modal would fall back to the generic confirm screen and the
// stepper would not advance through them. Detected by name (not by the trading form flag) so the
// actual payment request confirmation drives the review, regardless of feature state.
export const PAYMENT_REQUEST_BUTTON_NAMES = ['confirm_payment_request', 'confirm_trade'];

export const ADDRESS_MAX_LENGTH = 150;
export const AMOUNT_MAX_LENGTH = 255;
export const OP_RETURN_MAX_LENGTH = 255;
