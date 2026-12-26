import { type EthereumSignTypedDataTypes } from '@trezor/connect-common';

import {
    type TypedDataLine,
    getTypedDataStructLines,
    getTypedMessageLines,
} from './formatTypedData';

const toText = (lines: TypedDataLine[]) =>
    lines
        .map(({ prefix, label, value }) => {
            const parts = [label === undefined ? undefined : `${label}:`, value];

            return `${prefix}${parts.filter(part => part !== undefined).join(' ')}`;
        })
        .join('\n');

const formatTypedDataStruct = (...params: Parameters<typeof getTypedDataStructLines>) =>
    toText(getTypedDataStructLines(...params));

const mailTypes = (members: EthereumSignTypedDataTypes['EIP712Domain']) => ({
    EIP712Domain: [{ name: 'name', type: 'string' }],
    Mail: members,
});

describe('formatTypedData', () => {
    it.each([
        ['0,5', 'note: 0,5'],
        ['pay 1,000 USDC', 'note: pay 1,000 USDC'],
        ['[verified] {admin}', 'note: [verified] {admin}'],
        ['say "hi"', 'note: say "hi"'],
        ['[]', 'note: []'],
    ])('shows the string %j whole', (note, expected) => {
        const types = mailTypes([{ name: 'note', type: 'string' }]);

        expect(formatTypedDataStruct(types, 'Mail', { note })).toBe(expected);
    });

    it('escapes characters that would start another line or read as an escape', () => {
        const types = mailTypes([{ name: 'note', type: 'string' }]);

        expect(formatTypedDataStruct(types, 'Mail', { note: 'a\nb c\\nd' })).toBe(
            'note: a\\nb\\u2028c\\\\nd',
        );
    });

    it.each([
        ['\u202E0001', 'note: \\u202e0001'],
        ['a\u2066b\u2069', 'note: a\\u2066b\\u2069'],
        ['a\u200Bb\uFEFF', 'note: a\\u200bb\\ufeff'],
        ['a\u{E0041}b', 'note: a\\udb40\\udc41b'],
        ['a\u3164b', 'note: a\\u3164b'],
        ['a\uFE00b', 'note: a\\ufe00b'],
        ['a\u{E0100}b', 'note: a\\udb40\\udd00b'],
    ])('escapes the format characters in %j that hide or reorder text', (note, expected) => {
        const types = mailTypes([{ name: 'note', type: 'string' }]);

        expect(formatTypedDataStruct(types, 'Mail', { note })).toBe(expected);
    });

    it('shows an array of structs as items starting with "- "', () => {
        const types = {
            ...mailTypes([{ name: 'items', type: 'Item[]' }]),
            Item: [
                { name: 'a', type: 'uint8' },
                { name: 'b', type: 'uint8' },
            ],
        };

        expect(
            formatTypedDataStruct(types, 'Mail', {
                items: [
                    { a: 1, b: 2 },
                    { a: 3, b: 4 },
                ],
            }),
        ).toBe(['items:', '  - a: 1', '    b: 2', '  - a: 3', '    b: 4'].join('\n'));
    });

    it('shows an empty array and a struct without members as [] and {}', () => {
        const types = {
            ...mailTypes([
                { name: 'list', type: 'uint8[]' },
                { name: 'empty', type: 'Empty' },
            ]),
            Empty: [],
        };

        expect(formatTypedDataStruct(types, 'Mail', { list: [], empty: { hidden: 1 } })).toBe(
            'list: []\nempty: {}',
        );
    });

    it('shows only the declared members, in the declared order', () => {
        const types = {
            EIP712Domain: [
                { name: 'name', type: 'string' },
                { name: 'version', type: 'string' },
            ],
        };

        expect(
            formatTypedDataStruct(types, 'EIP712Domain', {
                chainId: 1,
                version: '2',
                name: 'Permit',
            }),
        ).toBe('name: Permit\nversion: 2');
    });

    it('shows a fixed-size array only up to its size, and `Type[0]` as dynamic', () => {
        const types = mailTypes([
            { name: 'fixed', type: 'uint8[2]' },
            { name: 'dynamic', type: 'uint8[0]' },
        ]);

        expect(formatTypedDataStruct(types, 'Mail', { fixed: [1, 2, 3], dynamic: [1, 2, 3] })).toBe(
            ['fixed:', '  - 1', '  - 2', 'dynamic:', '  - 1', '  - 2', '  - 3'].join('\n'),
        );
    });

    it('shows a name declared again with another type whole, as one line', () => {
        const types = mailTypes([
            { name: 'to', type: 'string' },
            { name: 'to', type: 'string[]' },
        ]);

        expect(formatTypedDataStruct(types, 'Mail', { to: ['a', 'b'] })).toBe('to: ["a","b"]');
    });

    it.each([
        [true, 'true'],
        [false, 'false'],
        ['false', 'true'],
        ['0', 'true'],
        [0, 'false'],
        ['', 'false'],
    ])('shows the bool %j as the device signs it, %s', (approved, expected) => {
        const types = mailTypes([{ name: 'approved', type: 'bool' }]);

        expect(formatTypedDataStruct(types, 'Mail', { approved })).toBe(`approved: ${expected}`);
    });

    it.each([
        ['uint256', '0x10', '16'],
        ['uint256', '010', '10'],
        ['uint256', '1e3', '1000'],
        ['uint256', 1e21, '1000000000000000000000'],
        ['int8', '-0x1', '-1'],
        ['uint', ' 5 ', '5'],
        ['bytes', 'hello', '0x68656c6c6f'],
        ['bytes', 'ABC', '0x0abc'],
        ['bytes', '', '0x'],
        ['bytes4', '0Xabcdef01', '0xabcdef01'],
        [
            'address',
            'd8da6bf26964af9d7eed9e03e53415d37aa96045',
            '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
        ],
        ['address', 'twentycharactersabcd', '0x7477656E74796368617261637465727361626364'],
    ])('shows the %s %j as the device decodes it, %s', (type, value, expected) => {
        const types = mailTypes([{ name: 'value', type }]);

        expect(formatTypedDataStruct(types, 'Mail', { value })).toBe(`value: ${expected}`);
    });

    it.each([
        ['uint16', '3'],
        ['bytes', '0x0003'],
        ['string', '\\u0000\\u0003'],
    ])('shows a list in a %s as its length, which the device signs', (type, expected) => {
        const types = mailTypes([{ name: 'value', type }]);

        expect(formatTypedDataStruct(types, 'Mail', { value: ['a', 'b', 'c'] })).toBe(
            `value: ${expected}`,
        );
    });

    it.each([
        ['bytes', [65, 66], '0x4142'],
        ['bytes', [], '0x'],
        ['string', [65, 10, 66], 'A\\nB'],
        ['address', Array(20).fill(171), '0xABaBaBaBABabABabAbAbABAbABabababaBaBABaB'],
        ['uint8', [16], '16'],
    ])('shows binary data in a %s, %j, as the device decodes it, %s', (type, data, expected) => {
        const types = mailTypes([{ name: 'value', type }]);

        expect(formatTypedDataStruct(types, 'Mail', { value: { type: 'Buffer', data } })).toBe(
            `value: ${expected}`,
        );
    });

    it('shows an object that only resembles binary data as its JSON', () => {
        const types = mailTypes([{ name: 'value', type: 'bytes' }]);
        const value = { type: 'Buffer', data: [65], length: 1 };

        expect(formatTypedDataStruct(types, 'Mail', { value })).toBe(
            'value: {"type":"Buffer","data":[65],"length":1}',
        );
    });

    // The call fails on these, so there is no decoded value.
    it.each([
        ['uint256', '1e999999999'],
        ['uint256', '1.5'],
        ['uint8', 'five'],
        ['bytes', '5', 5],
    ])('shows the %s %j as it is', (type, expected, value: unknown = expected) => {
        const types = mailTypes([{ name: 'value', type }]);

        expect(formatTypedDataStruct(types, 'Mail', { value })).toBe(`value: ${expected}`);
    });

    it('shows a value that does not fit its type as its JSON, without escaping it again', () => {
        const types = mailTypes([{ name: 'to', type: 'Person' }]);

        expect(formatTypedDataStruct(types, 'Mail', { to: ['say "hi"\n \u2066'] })).toBe(
            'to: ["say \\"hi\\"\\n\\u2028\\u2066"]',
        );
    });

    it('shows a self-referencing type nested thousands of levels deep without throwing', () => {
        const types = mailTypes([
            { name: 'value', type: 'uint8' },
            { name: 'next', type: 'Mail' },
        ]);
        let message: Record<string, unknown> = { value: 0 };
        for (let level = 1; level < 3000; level++) {
            message = { value: level, next: message };
        }

        const lines = formatTypedDataStruct(types, 'Mail', message).split('\n');

        expect(lines[0]).toBe('value: 2999');
        expect(lines.at(-1)).toMatch(/^ +next: \{"value":2966,"next":\{/);
    });

    it('shows an empty message when the primary type is EIP712Domain', () => {
        const types = mailTypes([{ name: 'note', type: 'string' }]);

        expect(
            getTypedMessageLines({
                types,
                primaryType: 'EIP712Domain',
                domain: {},
                message: { note: 'hi' },
            }),
        ).toEqual([]);
    });
});
