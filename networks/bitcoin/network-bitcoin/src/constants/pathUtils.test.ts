import { getHDPath as parseHDPath } from '@trezor/crypto-utils';

import { getAccountType, getOutputScriptType, getScriptType } from './pathUtils';

const getHDPath = (path: string) => {
    const result = parseHDPath(path);
    if (!result.success) throw new Error(`invalid path ${path}`);

    return result.payload;
};

describe('bitcoin pathUtils', () => {
    it.each([
        { name: "m/44'/1'/0'", path: getHDPath("m/44'/1'/0'"), expected: 'SPENDADDRESS' },
        { name: "m/49'/1'/0'", path: getHDPath("m/49'/1'/0'"), expected: 'SPENDP2SHWITNESS' },
        { name: "m/84'/1'/0'", path: getHDPath("m/84'/1'/0'"), expected: 'SPENDWITNESS' },
        { name: "m/86'/1'/0'", path: getHDPath("m/86'/1'/0'"), expected: 'SPENDTAPROOT' },
        { name: 'slip-25', path: getHDPath("m/10025'/1'/0'/1'"), expected: 'SPENDTAPROOT' },
        // not a bip48 path, SPENDADDRESS will be used
        { name: 'bip48 without script type', path: getHDPath("m/48'/1'/0'"), expected: undefined },
        { name: 'bip48 multisig', path: getHDPath("m/48'/1'/0'/0'"), expected: 'SPENDMULTISIG' },
        {
            name: 'bip48 p2sh-segwit',
            path: getHDPath("m/48'/1'/0'/1'"),
            expected: 'SPENDP2SHWITNESS',
        },
        { name: 'bip48 segwit', path: getHDPath("m/48'/1'/0'/2'"), expected: 'SPENDWITNESS' },
        { name: 'empty path', path: [], expected: undefined },
        { name: 'unknown purpose', path: [0], expected: undefined },
    ])('getScriptType returns $expected for $name', ({ path, expected }) => {
        expect(getScriptType(path)).toEqual(expected);
    });

    it.each([
        { name: "m/44'/1'/0'", path: getHDPath("m/44'/1'/0'"), expected: 'PAYTOADDRESS' },
        { name: "m/49'/1'/0'", path: getHDPath("m/49'/1'/0'"), expected: 'PAYTOP2SHWITNESS' },
        { name: "m/84'/1'/0'", path: getHDPath("m/84'/1'/0'"), expected: 'PAYTOWITNESS' },
        { name: "m/86'/1'/0'", path: getHDPath("m/86'/1'/0'"), expected: 'PAYTOTAPROOT' },
        { name: 'slip-25', path: getHDPath("m/10025'/1'/0'/1'"), expected: 'PAYTOTAPROOT' },
        // not a bip48 path, PAYTOADDRESS will be used
        { name: 'bip48 without script type', path: getHDPath("m/48'/1'/0'"), expected: undefined },
        { name: 'bip48 multisig', path: getHDPath("m/48'/1'/0'/0'"), expected: 'PAYTOMULTISIG' },
        {
            name: 'bip48 p2sh-segwit',
            path: getHDPath("m/48'/1'/0'/1'"),
            expected: 'PAYTOP2SHWITNESS',
        },
        { name: 'bip48 segwit', path: getHDPath("m/48'/1'/0'/2'"), expected: 'PAYTOWITNESS' },
        // compatibility for Casa
        { name: 'unhardened 49', path: getHDPath("m/49/1'/0'"), expected: 'PAYTOP2SHWITNESS' },
        { name: 'empty path', path: [], expected: undefined },
        { name: 'unknown purpose', path: [0], expected: undefined },
    ])('getOutputScriptType returns $expected for $name', ({ path, expected }) => {
        expect(getOutputScriptType(path)).toEqual(expected);
    });

    it.each([
        { name: "m/44'/1'/0'", path: getHDPath("m/44'/1'/0'"), expected: 'p2pkh' },
        // NOTE: missing "multisig" account type
        { name: "m/48'/1'/0'", path: getHDPath("m/48'/1'/0'"), expected: 'p2pkh' },
        { name: "m/49'/1'/0'", path: getHDPath("m/49'/1'/0'"), expected: 'p2sh' },
        { name: "m/84'/1'/0'", path: getHDPath("m/84'/1'/0'"), expected: 'p2wpkh' },
        { name: "m/86'/1'/0'", path: getHDPath("m/86'/1'/0'"), expected: 'p2tr' },
        { name: 'slip-25', path: getHDPath("m/10025'/1'/0'/1'"), expected: 'p2tr' },
        { name: 'empty path', path: [], expected: 'p2pkh' },
        { name: 'unknown purpose', path: [0], expected: 'p2pkh' },
        { name: 'missing path', path: undefined, expected: 'p2pkh' },
    ])('getAccountType returns $expected for $name', ({ path, expected }) => {
        expect(getAccountType(path)).toEqual(expected);
    });
});
