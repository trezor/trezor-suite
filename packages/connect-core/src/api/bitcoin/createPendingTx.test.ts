import { Transaction, address as baddress, networks, script } from '@trezor/utxo-lib';

import { createPendingTransaction } from './createPendingTx';

describe('helpers/createPendingTransaction', () => {
    // A minimal legacy (non-segwit) transaction. For legacy txs weight() === 4 * byteLength(),
    // so it cleanly distinguishes the byte size from the weight units.
    const hex =
        '01000000016d20f69067ad1ffd50ee7c0f377dde2c932ccb03e84b5659732da99c20f1f650010000006b483045022100a200ea1278c3d32251a63c56f5f0861f48167c61d84de8d951eac1204856ccd402201fc03f446557bcbcef1e473616bb7bddc96561b656b7ddd6b419501543ed5044012102a7a079c1ef9916b289c2ff21a992c808d0de3dfcf8a9f163205c5c9e21f55d5cffffffff0110270000000000001976a914de9b2a8da088824e8fe51debea566617d851537888ac00000000';

    it('reports size in bytes (byteLength), not weight units', () => {
        const tx = Transaction.fromHex(hex, { network: networks.bitcoin });
        const pending = createPendingTransaction(tx, {
            addresses: { used: [], unused: [], change: [] },
            inputs: [],
            outputs: [],
        });

        expect(pending.size).toBe(tx.byteLength());
        expect(pending.vsize).toBe(tx.virtualSize());
        // Guards the regression: weight() is 4x the byte size for a legacy tx.
        expect(pending.size).not.toBe(tx.weight());
    });

    it('propagates signed output scripts for payment, binary OP_RETURN, and OP_PUSHDATA1 outputs', () => {
        const recipient = '1MJ2tj2ThBE62zXbBYA5ZaN3fdve5CPAz1';
        const paymentScript = baddress.toOutputScript(recipient, networks.bitcoin);
        const binaryData = '000102ff8089abcd';
        const binaryOpReturnScript = script.encodeOpReturn(Buffer.from(binaryData, 'hex'));
        const longData = '61'.repeat(80);
        const longOpReturnScript = script.encodeOpReturn(Buffer.from(longData, 'hex'));

        const tx = new Transaction({ network: networks.bitcoin });
        tx.ins.push({
            hash: Buffer.alloc(32, 1),
            index: 0,
            script: Buffer.alloc(0),
            sequence: 0xfffffffd,
            witness: [],
        });
        tx.outs.push(
            { script: paymentScript, value: '10000' },
            { script: binaryOpReturnScript, value: '0' },
            { script: longOpReturnScript, value: '0' },
        );

        const pending = createPendingTransaction(tx, {
            addresses: { used: [], unused: [], change: [] },
            inputs: [
                {
                    prev_hash: '01'.repeat(32),
                    prev_index: 0,
                    amount: '10500',
                    address_n: [2147483732, 2147483648, 2147483648, 0, 0],
                },
            ],
            outputs: [
                {
                    script_type: 'PAYTOADDRESS',
                    address: recipient,
                    amount: '10000',
                },
                {
                    script_type: 'PAYTOOPRETURN',
                    op_return_data: binaryData,
                    amount: '0',
                },
                {
                    script_type: 'PAYTOOPRETURN',
                    op_return_data: longData,
                    amount: '0',
                },
            ],
        });

        expect(pending.vout).toEqual([
            {
                n: 0,
                isAddress: true,
                addresses: [recipient],
                value: '10000',
                hex: paymentScript.toString('hex'),
            },
            {
                n: 1,
                isAddress: false,
                addresses: [`OP_RETURN (${Buffer.from(binaryData, 'hex').toString('ascii')})`],
                value: '0',
                hex: '6a08000102ff8089abcd',
            },
            {
                n: 2,
                isAddress: false,
                addresses: [`OP_RETURN (${'a'.repeat(80)})`],
                value: '0',
                hex: `6a4c50${longData}`,
            },
        ]);
    });
});
