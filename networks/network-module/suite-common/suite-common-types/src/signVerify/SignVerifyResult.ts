import type { DeviceCancelledErrType, DeviceErrorType } from '@trezor/device';

export type SignedMessage = {
    signature: string;
    pubKey?: string;
};

export type SignError = DeviceCancelledErrType | DeviceErrorType;

export type VerifyError = DeviceCancelledErrType | DeviceErrorType;

export type SignVerifyError = SignError | VerifyError;
