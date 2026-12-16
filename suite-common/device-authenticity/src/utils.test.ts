import type { AuthenticateDeviceResult } from '@trezor/connect';

import { isDeviceAuthenticityValid } from './utils';

const allProofsValid: AuthenticateDeviceResult = {
    optigaResult: { valid: true, rootPubKey: 'optiga-root-pub-key' },
    tropicResult: { valid: true, rootPubKey: 'tropic-root-pub-key' },
    mcuResult: { valid: true, rootPubKey: 'mcu-root-pub-key' },
};

const allProofsInvalid: AuthenticateDeviceResult = {
    optigaResult: { valid: false, error: 'ROOT_PUBKEY_NOT_FOUND' },
    tropicResult: { valid: false, error: 'ROOT_PUBKEY_NOT_FOUND' },
    mcuResult: { valid: false, error: 'ROOT_PUBKEY_NOT_FOUND' },
};

const allRemotelyEnabled = {
    isOptigaRemotelyDisabled: false,
    isTropicRemotelyDisabled: false,
    isMCURemotelyDisabled: false,
};

const allRemotelyDisabled = {
    isOptigaRemotelyDisabled: true,
    isTropicRemotelyDisabled: true,
    isMCURemotelyDisabled: true,
};

describe(isDeviceAuthenticityValid.name, () => {
    it('is valid when all proofs are valid', () => {
        expect(isDeviceAuthenticityValid({ result: allProofsValid, ...allRemotelyEnabled })).toBe(
            true,
        );
    });

    it('is invalid when a proof is invalid', () => {
        const result: AuthenticateDeviceResult = {
            ...allProofsValid,
            tropicResult: { valid: false, error: 'INVALID_DEVICE_SIGNATURE' },
        };

        expect(isDeviceAuthenticityValid({ result, ...allRemotelyEnabled })).toBe(false);
    });

    it('is valid when invalid proofs are remotely disabled', () => {
        expect(
            isDeviceAuthenticityValid({ result: allProofsInvalid, ...allRemotelyDisabled }),
        ).toBe(true);
    });

    it('is invalid when there is an overall error, even if all proofs are valid', () => {
        const result: AuthenticateDeviceResult = {
            ...allProofsValid,
            overallError: 'SERIAL_NUMBER_MISMATCH',
        };

        expect(isDeviceAuthenticityValid({ result, ...allRemotelyEnabled })).toBe(false);
    });

    it('is invalid when there is an overall error, even if all proof types are remotely disabled', () => {
        const result: AuthenticateDeviceResult = {
            ...allProofsValid,
            overallError: 'SERIAL_NUMBER_MISMATCH',
        };

        expect(isDeviceAuthenticityValid({ result, ...allRemotelyDisabled })).toBe(false);
    });
});
