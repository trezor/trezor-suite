import { sanitizeString } from './formatUtils';

describe('sanitizeString', () => {
    it.each([
        ['en dash', 'Libor – MacBook Air', 'Libor - MacBook Air'],
        ['em dash', 'Libor—MacBook', 'Libor-MacBook'],
        ['other dashes', 'a‐b‑c‒d―e−f', 'a-b-c-d-e-f'],
        ['curly apostrophe', 'Libor’s MacBook', "Libor's MacBook"],
        ['curly single quotes', '‘Mac’', "'Mac'"],
        ['curly double quotes', '“Mac” „Book‟', '"Mac" "Book"'],
        ['ellipsis', 'Mac…', 'Mac...'],
        ['non-breaking space', 'My MacBook', 'My MacBook'],
        ['unicode spaces', 'My Mac Book　Air', 'My Mac Book Air'],
        ['control characters', 'My\u0000Mac\u0007Book\n', 'My Mac Book'],
        ['whitespace', '  My   MacBook \t Air  ', 'My MacBook Air'],
    ])('normalizes %s', (_name, input, expected) => {
        expect(sanitizeString(input)).toBe(expected);
    });

    it.each([
        ['plain ASCII', 'Libor\'s MacBook Air - 13" (2020)'],
        ['Latin diacritics', 'Počítač Libora'],
        ['non-Latin names', 'Компьютер 田中のMac'],
        ['emoji', 'Mac \u{1F4BB}'],
    ])('keeps %s unchanged', (_name, input) => {
        expect(sanitizeString(input)).toBe(input);
    });

    it('returns empty string when nothing is left, so callers can fall back to a default', () => {
        expect(sanitizeString('  \u0000 ')).toBe('');
        expect(sanitizeString('')).toBe('');
    });

    it('returns undefined for missing value', () => {
        expect(sanitizeString()).toBeUndefined();
        // @ts-expect-error not a string
        expect(sanitizeString(42)).toBeUndefined();
    });
});
