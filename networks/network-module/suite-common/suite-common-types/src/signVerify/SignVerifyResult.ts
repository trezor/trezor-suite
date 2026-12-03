import type { DeviceCancelledErrType, DeviceErrorType } from '@trezor/device';

export type SignError = DeviceCancelledErrType | DeviceErrorType;

export type VerifyError = DeviceCancelledErrType | DeviceErrorType;

export type SignVerifyError = SignError | VerifyError;
