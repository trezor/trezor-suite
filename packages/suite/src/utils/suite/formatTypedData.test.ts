import { formatTypedData } from './formatTypedData';

describe('utils/suite/formatTypedData', () => {
    it.each([
        ['0,5', 'note: 0,5'],
        ['pay 1,000 USDC', 'note: pay 1,000 USDC'],
        ['[verified] {admin}', 'note: [verified] {admin}'],
        ['say "hi"', 'note: say "hi"'],
        ['[]', 'note: []'],
    ])('shows the string %j whole', (note, expected) => {
        expect(formatTypedData({ note })).toBe(expected);
    });

    it('escapes characters that would start another line or read as an escape', () => {
        expect(formatTypedData({ note: 'a\nb c\\nd' })).toBe('note: a\\nb\\u2028c\\\\nd');
    });

    it('shows an array of structs as items starting with "- "', () => {
        expect(
            formatTypedData({
                items: [
                    { a: 1, b: 2 },
                    { a: 3, b: 4 },
                ],
            }),
        ).toBe(['items:', '  - a: 1', '    b: 2', '  - a: 3', '    b: 4'].join('\n'));
    });

    it('shows an empty array and an empty object as [] and {}', () => {
        expect(formatTypedData({ list: [], empty: {} })).toBe('list: []\nempty: {}');
    });

    // The lines ignore `types`, which decides what Connect sends the device. These tests document
    // the review showing what the device neither shows nor signs.
    it('shows every key of the data, in the order of the data', () => {
        expect(formatTypedData({ chainId: 1, version: '2', name: 'Permit' })).toBe(
            'chainId: 1\nversion: 2\nname: Permit',
        );
    });

    it('shows every item of an array, whatever size its type declares', () => {
        expect(formatTypedData({ fixed: [1, 2, 3] })).toBe(
            ['fixed:', '  - 1', '  - 2', '  - 3'].join('\n'),
        );
    });

    it.each([
        ['false', 'false'],
        ['0', '0'],
    ])('shows the bool %j as its text, %s', (approved, expected) => {
        expect(formatTypedData({ approved })).toBe(`approved: ${expected}`);
    });

    it('shows a value nested thousands of levels deep without throwing', () => {
        let message: Record<string, unknown> = { value: 0 };
        for (let level = 1; level < 3000; level++) {
            message = { value: level, next: message };
        }

        const lines = formatTypedData(message).split('\n');

        expect(lines[0]).toBe('value: 2999');
        expect(lines.at(-2)).toMatch(/^ +next:$/);
        expect(lines.at(-1)).toMatch(/^ +\{"value":2966,"next":\{/);
    });
});
