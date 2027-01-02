import { promiseAllSequence } from '@trezor/utils';
import { Transaction, networks } from '@trezor/utxo-lib';

import fixtures from './__fixtures__/signtxVerify';
import { deriveOutputScript, verifyTx } from './signtxVerify';

describe('helpers/signtxVerify', () => {
    fixtures.forEach(({ description, network, inputs, outputs, tx, error, getHDNode }) => {
        it(description, async () => {
            const coinInfo = {
                // @ts-expect-error keyof networks
                network: network ? networks[network] : networks.bitcoin,
            };

            const call = async () =>
                verifyTx(tx, {
                    inputs,
                    // @ts-expect-error
                    outputs,
                    outputScripts: await promiseAllSequence(
                        outputs.map(
                            output => () =>
                                deriveOutputScript(
                                    // @ts-expect-error
                                    getHDNode || (() => Promise.resolve({ xpub: '' })),
                                    output,
                                    coinInfo.network,
                                ),
                        ),
                    ),
                    network: coinInfo.network,
                });

            if (error) {
                await expect(call()).rejects.toThrow(error);
            } else {
                await expect(call()).resolves.not.toThrow();
            }
        });
    });

    it.each([
        ['one-byte 0x01 payload', '01', '6a0101'],
        ['one-byte 0x81 payload', '81', '6a0181'],
        ['80-byte OP_PUSHDATA1 payload', '61'.repeat(80), `6a4c50${'61'.repeat(80)}`],
    ])(
        'verifies firmware-encoded OP_RETURN output script for %s',
        async (_, opReturnData, expectedScriptHex) => {
            const tx = new Transaction({ network: networks.bitcoin });
            tx.ins.push({
                hash: Buffer.alloc(32, 1),
                index: 0,
                script: Buffer.alloc(0),
                sequence: 0xfffffffd,
                witness: [],
            });
            tx.outs.push({ script: Buffer.from(expectedScriptHex, 'hex'), value: '0' });

            const outputs = [
                {
                    script_type: 'PAYTOOPRETURN' as const,
                    amount: '0',
                    op_return_data: opReturnData,
                },
            ];
            const derivedScript = await deriveOutputScript(
                (() => Promise.resolve({ xpub: '' })) as any,
                outputs[0],
                networks.bitcoin,
            );

            expect(derivedScript?.toString('hex')).toBe(expectedScriptHex);
            expect(() =>
                verifyTx(tx.toHex(), {
                    inputs: [{ prev_hash: '01'.repeat(32), prev_index: 0, amount: '1000' }],
                    outputs,
                    outputScripts: [derivedScript],
                    network: networks.bitcoin,
                }),
            ).not.toThrow();
        },
    );
});
