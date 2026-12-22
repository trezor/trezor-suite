import { ERRORS } from '@trezor/connect-common/src/constants';
import { isHex } from '@trezor/utils';

// The device refuses a key that is not 32 bytes; this fails earlier, with the name of the parameter.
export const assertXOnlyPubkey = (value: string, name: string) => {
    if (!isHex(value, { prefix: 'prohibited' }) || value.length !== 64) {
        throw ERRORS.TypedError(
            'Method_InvalidParameter',
            `${name} must be a 32-byte x-only public key, hex`,
        );
    }
};
