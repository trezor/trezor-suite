import { formatTypedData } from './formatTypedData';

describe(formatTypedData.name, () => {
    const types = { EIP712Domain: [], Mail: [{ name: 'note', type: 'string' }] };

    it.each([
        ['a\nb', 'note: a\\nb'],
        ['a\\nb', 'note: a\\\\nb'],
        ['a\tb', 'note: a\\u{9}b'],
        ['a\\u{9}b', 'note: a\\\\u{9}b'],
    ])('tells control characters from typed escapes in %j', (note, expected) => {
        expect(formatTypedData(types, 'Mail', { note })).toBe(expected);
    });
});
