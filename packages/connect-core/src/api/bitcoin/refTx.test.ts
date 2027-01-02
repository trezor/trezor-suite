import { Transaction, address as baddress, networks } from '@trezor/utxo-lib';

import * as fixtures from './__fixtures__/refTx';
import { transformRawTransactions } from './refTx';

const PREV_HASH = '01'.repeat(32);

const buildOrigTxHex = (opReturnScriptHex: string) => {
    const tx = new Transaction({ network: networks.bitcoin });
    tx.ins.push({
        hash: Buffer.alloc(32, 1),
        index: 1,
        script: Buffer.alloc(0),
        sequence: 0xfffffffd,
        witness: [],
    });
    tx.outs.push(
        { script: Buffer.from(opReturnScriptHex, 'hex'), value: '0' },
        {
            script: baddress.toOutputScript('1MJ2tj2ThBE62zXbBYA5ZaN3fdve5CPAz1', networks.bitcoin),
            value: '10000',
        },
    );

    return { txid: tx.getId(), hex: tx.toHex() };
};

describe('core/methods/tx/refTx', () => {
    describe('transformRawTransactions', () => {
        fixtures.transformRawTransactions.forEach(f => {
            it(` ${f.description}`, () => {
                if (f.error) {
                    expect(() => transformRawTransactions(f.params as any)).toThrow(f.error);
                } else {
                    expect(transformRawTransactions(f.params as any)).toEqual(f.result);
                }
            });
        });

        it.each([
            ['one-byte 0x01 payload', '6a0101', '01'],
            ['one-byte 0x81 payload', '6a0181', '81'],
            ['80-byte OP_PUSHDATA1 payload', `6a4c50${'61'.repeat(80)}`, '61'.repeat(80)],
        ])(
            'transforms original tx with %s into PAYTOOPRETURN',
            (_, scriptHex, expectedOpReturnData) => {
                const { txid, hex } = buildOrigTxHex(scriptHex);

                const [origTx] = transformRawTransactions({
                    transactions: [{ txid, hex } as any],
                    inputs: [
                        {
                            prev_hash: PREV_HASH,
                            prev_index: 1,
                            address_n: [2147483732, 2147483648, 2147483648, 0, 0],
                            amount: '15000',
                            script_type: 'SPENDWITNESS',
                        },
                    ],
                    addresses: { used: [], unused: [], change: [] },
                    origTxids: [txid],
                    coinInfo: { network: networks.bitcoin } as any,
                });

                expect(origTx?.outputs?.[0]).toEqual({
                    script_type: 'PAYTOOPRETURN',
                    amount: '0',
                    op_return_data: expectedOpReturnData,
                });
            },
        );

        it('rejects original tx with opcode-encoded OP_RETURN OP_1 (6a51)', () => {
            const { txid, hex } = buildOrigTxHex('6a51');

            expect(() =>
                transformRawTransactions({
                    transactions: [{ txid, hex } as any],
                    inputs: [
                        {
                            prev_hash: PREV_HASH,
                            prev_index: 1,
                            address_n: [2147483732, 2147483648, 2147483648, 0, 0],
                            amount: '15000',
                            script_type: 'SPENDWITNESS',
                        },
                    ],
                    addresses: { used: [], unused: [], change: [] },
                    origTxids: [txid],
                    coinInfo: { network: networks.bitcoin } as any,
                }),
            ).toThrow(`transformOrigTransactions: invalid output at ${txid} [0]`);
        });
    });
});
