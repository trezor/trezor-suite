import { isTrezorDeviceWithState } from '@suite-common/device';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { asWalletDescriptor } from '@trezor/device-utils';

import { type ReferralStandardWallet } from '../src/referralAction';
import { getReferralKeyFromCipheredValue } from '../src/referralKey';

export const mockCipheredValue = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
export const mockReferralKey = getReferralKeyFromCipheredValue(mockCipheredValue);

export const mockReferralWallet = (): ReferralStandardWallet => {
    const walletDescriptor = asWalletDescriptor('standard');
    const device = mockSuiteDevice({
        connected: true,
        instance: 1,
        state: { staticSessionId: `${walletDescriptor}@device-id:1` },
    });

    if (!isTrezorDeviceWithState(device)) throw new Error('Expected a standard wallet');

    return { device, walletDescriptor };
};
