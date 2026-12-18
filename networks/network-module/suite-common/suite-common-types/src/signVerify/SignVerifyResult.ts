import type { DeviceCancelledErrType, DeviceErrorType } from '@trezor/device';

export type SignVerifyError = DeviceCancelledErrType | DeviceErrorType;
