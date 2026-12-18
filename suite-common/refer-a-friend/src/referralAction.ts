import { type Dispatch } from '@reduxjs/toolkit';

import { type TrezorDeviceWithState } from '@suite-common/suite-types';
import { type WalletDescriptor } from '@trezor/device-utils';
import { type Result } from '@trezor/type-utils';

import { type ReferralKeySessionCache } from './key/createReferralKeySessionCache';
import { type ReferralError } from './referAFriendTypes';

export type ReferralDispatchDep = { dispatch: Dispatch };

export type RemoveReferralKeyFromSessionDep = {
    removeReferralKeyFromSession: ReferralKeySessionCache['remove'];
};

export type ReferralStandardWallet = {
    device: TrezorDeviceWithState;
    walletDescriptor: WalletDescriptor;
};

export type GetReferralStandardWalletDep = {
    getReferralStandardWallet: (deviceId: string) => ReferralStandardWallet | null;
};

export type DeviceIdParams = { deviceId: string };

export type ReferralActionResult = Result<void, ReferralError>;

/** @serviceContract */
export type ReferralAction = (params: DeviceIdParams) => Promise<ReferralActionResult>;

// The page is blocked without a standard wallet, so the actions should never get here without it.
export const standardWalletUnavailableError: ReferralError = {
    message: 'Standard wallet unavailable',
};
