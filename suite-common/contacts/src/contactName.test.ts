import { err, ok } from '@trezor/type-utils';

import { MAX_CONTACT_NAME_LENGTH, validateContactName } from './contactName';

describe(validateContactName.name, () => {
    // Names from the firmware's test_display_name (core/tests/test_apps.common.contacts.py).
    it.each(['Alice', 'Bob & Co.'])('accepts %j as the firmware does', name => {
        expect(validateContactName(name)).toEqual(ok(name));
    });

    it.each([
        ['empty', '', 'Empty'],
        ['longer than 32 bytes', 'x'.repeat(33), 'TooLong'],
        ['with a leading space', ' Alice', 'SurroundingSpace'],
        ['with a trailing space', 'Alice ', 'SurroundingSpace'],
        ['with a line feed', 'Al\nice', 'NotPlainAscii'],
        ['with a tab', 'Al\tice', 'NotPlainAscii'],
        ['with a delete character', 'Alice\x7f', 'NotPlainAscii'],
        ['with an accent', 'Alic\u00e9', 'NotPlainAscii'],
        ['with a zero-width space', 'Al\u200bice', 'NotPlainAscii'],
        ['with a bidi override', 'Al\u202eice', 'NotPlainAscii'],
    ])('refuses a name %s as the firmware does', (_, name, error) => {
        expect(validateContactName(name)).toEqual(err(error));
    });

    it('accepts every printable ASCII character', () => {
        for (let code = 0x20; code <= 0x7e; code++) {
            const name = `a${String.fromCharCode(code)}b`;

            expect(validateContactName(name)).toEqual(ok(name));
        }
    });

    it('refuses a trailing line feed', () => {
        expect(validateContactName('Alice\n')).toEqual(err('NotPlainAscii'));
    });

    it('refuses a name of spaces only', () => {
        expect(validateContactName('  ')).toEqual(err('SurroundingSpace'));
    });

    it('limits the length below the 32 bytes of the firmware', () => {
        const longestName = 'x'.repeat(MAX_CONTACT_NAME_LENGTH);

        expect(MAX_CONTACT_NAME_LENGTH).toBe(20);
        expect(validateContactName(longestName)).toEqual(ok(longestName));
        expect(validateContactName(`${longestName}x`)).toEqual(err('TooLong'));
        // The firmware accepts this one.
        expect(validateContactName('x'.repeat(32))).toEqual(err('TooLong'));
    });

    it.each([
        ['20 characters in 40 bytes', '\u00e9'.repeat(20), 'NotPlainAscii'],
        ['16 characters in 32 bytes', '\u00e9'.repeat(16), 'NotPlainAscii'],
        ['10 emoji in 40 bytes', '\u{1f600}'.repeat(10), 'NotPlainAscii'],
        ['11 emoji in 44 bytes', '\u{1f600}'.repeat(11), 'TooLong'],
        ['a letter with a combining accent', 'e\u0301', 'NotPlainAscii'],
    ])('refuses multi-byte names: %s', (_, name, error) => {
        expect(validateContactName(name)).toEqual(err(error));
    });
});
