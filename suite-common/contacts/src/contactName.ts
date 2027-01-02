import { type Result, err, ok } from '@trezor/type-utils';

/** A contact name fits one line of the Trezor's output screen. */
export const MAX_CONTACT_NAME_LENGTH = 20;

const PRINTABLE_ASCII = /^[\x20-\x7e]*$/;

export type ContactNameError = 'Empty' | 'TooLong' | 'NotPlainAscii' | 'SurroundingSpace';

/**
 * The Trezor authorizes only a plain-text name: printable ASCII, at most 32 bytes, with no leading
 * or trailing space. Suite keeps names shorter, so they fit one line of the output screen.
 */
export const validateContactName = (name: string): Result<string, ContactNameError> => {
    if (name.length === 0) {
        return err('Empty');
    }

    if (name.length > MAX_CONTACT_NAME_LENGTH) {
        return err('TooLong');
    }

    if (!PRINTABLE_ASCII.test(name)) {
        return err('NotPlainAscii');
    }

    if (name.startsWith(' ') || name.endsWith(' ')) {
        return err('SurroundingSpace');
    }

    return ok(name);
};
