import type { PROTO } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { isHex } from '@trezor/utils';

const PUBKEY_BYTES = 32;
const SIGNATURE_BYTES = 64;
const MAC_BYTES = 32;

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

/**
 * Refuses a contact the device would refuse, and one it would silently leave out: without a name it
 * can show and the code that authorizes the name, it shows only the bare address.
 */
export const assertOutputContact = (output: PROTO.TxOutputType) => {
    const { address, payment_req_index, contact } = output;
    const isMultisig = 'multisig' in output && !!output.multisig;

    if (!address || isMultisig || typeof payment_req_index === 'number') {
        throw invalidParameter(
            'Contact can be only on an output with an address, without multisig and a payment request',
        );
    }

    assertContactPubkey(contact?.pubkey);
    assertHexBytes(contact?.signature, SIGNATURE_BYTES, 'Contact signature');
    assertContactName(contact?.name);
    assertHexBytes(contact?.mac, MAC_BYTES, 'Contact mac');
};
