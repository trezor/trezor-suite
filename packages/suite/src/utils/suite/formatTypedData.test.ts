import { simplifyJSON } from './formatTypedData';

// simplifyJSON strips `{}",[]` from the whole JSON text of the typed data, values included.
// These tests document what the review shows today, characters of the values missing.
describe('utils/suite/formatTypedData', () => {
    it.each([
        ['0,5', 'note: 05'],
        ['pay 1,000 USDC', 'note: pay 1000 USDC'],
        ['[verified] {admin}', 'note: verified admin'],
        ['say "hi"', 'note: say \\hi\\'],
        ['[]', 'note:'],
    ])('drops punctuation from the string %j', (note, expected) => {
        expect(simplifyJSON({ note })).toBe(expected);
    });

    it('shows line breaks as JSON escapes and keeps a line separator raw', () => {
        expect(simplifyJSON({ note: 'a\nb c\\nd' })).toBe('note: a\\nb c\\\\nd');
    });

    it('runs the structs of an array together', () => {
        expect(
            simplifyJSON({
                items: [
                    { a: 1, b: 2 },
                    { a: 3, b: 4 },
                ],
            }),
        ).toBe(['items: ', '    a: 1', '    b: 2', '    a: 3', '    b: 4'].join('\n'));
    });

    it('drops an empty array and an empty object', () => {
        expect(simplifyJSON({ list: [], empty: {} })).toBe('list: \nempty:');
    });
});
