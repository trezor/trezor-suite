import { ERRORS } from '@trezor/connect-common/src/constants';
import { isHex } from '@trezor/utils';

const PUBKEY_BYTES = 32;

// The names the device shows: 1 to 32 printable ASCII characters, without a leading or trailing space.
const CONTACT_NAME_REGEX = /^[\x21-\x7e](?:[\x20-\x7e]{0,30}[\x21-\x7e])?$/;

const invalidParameter = (message: string) => ERRORS.TypedError('Method_InvalidParameter', message);

const assertHexBytes = (value: unknown, bytes: number, name: string) => {
    if (!isHex(value, { prefix: 'prohibited' }) || value.length !== bytes * 2) {
        throw invalidParameter(`${name} must be ${bytes} bytes, hex without a prefix`);
    }
};

export const assertContactPubkey = (pubkey: unknown) =>
    assertHexBytes(pubkey, PUBKEY_BYTES, 'Contact pubkey');

export const assertContactName = (name: unknown) => {
    if (typeof name !== 'string' || !CONTACT_NAME_REGEX.test(name)) {
        throw invalidParameter(
            'Contact name must be 1 to 32 printable ASCII characters without a leading or trailing space',
        );
    }
};
