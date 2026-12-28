import { addHexPrefix } from './addHexPrefix';

describe(addHexPrefix.name, () => {
    it.each([
        ['adds the prefix', 'aB12', '0xaB12'],
        ['keeps 0x', '0xaB12', '0xaB12'],
        ['keeps 0X', '0XaB12', '0XaB12'],
        ['turns an empty string into a bare prefix', '', '0x'],
        ['adds the prefix to a hex string that starts with 0', '0a', '0x0a'],
    ])('%s', (_, hex, expected) => {
        expect(addHexPrefix(hex)).toBe(expected);
    });
});
