import { networks } from '@trezor/utxo-lib';

import * as fixtures from './__fixtures__/outputs';
import { parseOutputScript, validateTrezorOutputs } from './outputs';

describe('core/methods/tx/outputs', () => {
    describe('validateTrezorOutputs', () => {
        const coinInfo: any = { network: networks.bitcoin, label: 'Bitcoin' };
        fixtures.validateTrezorOutputs.forEach((f: any) => {
            it(f.description, () => {
                if (f.result) {
                    expect(validateTrezorOutputs(f.params, coinInfo)).toMatchObject(f.result);
                } else {
                    expect(() => validateTrezorOutputs(f.params, coinInfo)).toThrow(f.error);
                }
            });
        });
    });

    describe('parseOutputScript', () => {
        it('parses standard address scripts', () => {
            const p2pkh = Buffer.from('76a914de9b2a8da088824e8fe51debea566617d851537888ac', 'hex');
            expect(parseOutputScript(p2pkh, networks.bitcoin)).toEqual({
                type: 'address',
                address: '1MJ2tj2ThBE62zXbBYA5ZaN3fdve5CPAz1',
            });
        });

        it.each([
            ['binary payload', '6a08000102ff8089abcd', '000102ff8089abcd'],
            ['80-byte OP_PUSHDATA1 payload', `6a4c50${'61'.repeat(80)}`, '61'.repeat(80)],
            ['one-byte 0x01 payload', '6a0101', '01'],
            ['one-byte 0x10 payload', '6a0110', '10'],
            ['one-byte 0x81 payload', '6a0181', '81'],
        ])('parses OP_RETURN with %s', (_, scriptHex, expectedData) => {
            expect(parseOutputScript(Buffer.from(scriptHex, 'hex'), networks.bitcoin)).toEqual({
                type: 'data',
                data: expectedData,
            });
        });

        it.each([
            ['empty OP_RETURN (OP_0)', '6a00'],
            ['bare OP_RETURN', '6a'],
            ['opcode-encoded OP_1', '6a51'],
            ['opcode-encoded OP_1NEGATE', '6a4f'],
            ['non-minimal OP_PUSHDATA1', '6a4c0101'],
            ['multi-push OP_RETURN', '6a02010201ff'],
        ])('treats %s as unknown', (_, scriptHex) => {
            expect(parseOutputScript(Buffer.from(scriptHex, 'hex'), networks.bitcoin)).toEqual({
                type: 'unknown',
            });
        });
    });
});
