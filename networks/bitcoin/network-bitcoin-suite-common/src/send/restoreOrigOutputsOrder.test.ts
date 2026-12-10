import type { RbfTransactionParamsBitcoin } from '@trezor/network-module-suite-common-types';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import { restoreOrigOutputsOrder } from './restoreOrigOutputsOrder';

const paymentOutput = (address: string, amount: string): PROTO.TxOutputType => ({
    address,
    amount,
    script_type: 'PAYTOADDRESS',
});

const changeOutput = (amount: string): PROTO.TxOutputType => ({
    address_n: [],
    amount,
    script_type: 'PAYTOWITNESS',
});

const opReturnOutput = (op_return_data: string): PROTO.TxOutputType => ({
    script_type: 'PAYTOOPRETURN',
    op_return_data,
    amount: '0',
});

const origPayment = (
    address: string,
    amount: string,
): RbfTransactionParamsBitcoin['outputs'][number] => ({
    type: 'payment',
    address,
    amount,
    formattedAmount: amount,
});

const origChange = (amount: string): RbfTransactionParamsBitcoin['outputs'][number] => ({
    type: 'change',
    address: 'CHANGE',
    amount,
    formattedAmount: amount,
});

const origOpReturn = (dataHex: string): RbfTransactionParamsBitcoin['outputs'][number] => ({
    type: 'opreturn',
    dataHex,
    dataAscii: dataHex,
});

const withOrig = (output: PROTO.TxOutputType, orig_index: number): PROTO.TxOutputType => ({
    ...output,
    orig_index,
    orig_hash: 'txid',
});

describe(restoreOrigOutputsOrder.name, () => {
    test.each<{
        description: string;
        outputs: PROTO.TxOutputType[];
        origOutputs: RbfTransactionParamsBitcoin['outputs'];
        expected: PROTO.TxOutputType[];
    }>([
        {
            description: 'order not changed',
            outputs: [paymentOutput('ABCD', '1'), changeOutput('2')],
            origOutputs: [origPayment('ABCD', '1'), origChange('2')],
            expected: [withOrig(paymentOutput('ABCD', '1'), 0), withOrig(changeOutput('2'), 1)],
        },
        {
            description: 'order not changed: change-output is removed',
            outputs: [paymentOutput('ABCD', '1')],
            origOutputs: [origPayment('ABCD', '1'), origChange('2')],
            expected: [withOrig(paymentOutput('ABCD', '1'), 0)],
        },
        {
            description:
                'order changed: change-output is added on index 0, two external outputs with the same address',
            outputs: [changeOutput('2'), paymentOutput('ABCD', '1'), paymentOutput('ABCD', '3')],
            origOutputs: [origPayment('ABCD', '1'), origPayment('ABCD', '3')],
            expected: [
                withOrig(paymentOutput('ABCD', '1'), 0),
                withOrig(paymentOutput('ABCD', '3'), 1),
                changeOutput('2'),
            ],
        },
        {
            description: 'order changed: change-output removed from index 0',
            outputs: [paymentOutput('ABCD', '1')],
            origOutputs: [origChange('2'), origPayment('ABCD', '1')],
            expected: [withOrig(paymentOutput('ABCD', '1'), 1)],
        },
        {
            description: 'order changed: change-output added on last position',
            outputs: [paymentOutput('ABCD', '1'), changeOutput('2')],
            origOutputs: [origChange('2'), origPayment('ABCD', '1')],
            expected: [withOrig(changeOutput('2'), 0), withOrig(paymentOutput('ABCD', '1'), 1)],
        },
        {
            description: 'order changed: chaotic outputs mix',
            outputs: [
                opReturnOutput('AA'),
                paymentOutput('DCBA', '3'),
                paymentOutput('ABCD', '1'),
                paymentOutput('DEAD', '4'),
                changeOutput('2'),
            ],
            origOutputs: [origChange('2'), origOpReturn('AA'), origPayment('ABCD', '1')],
            expected: [
                withOrig(changeOutput('2'), 0),
                withOrig(opReturnOutput('AA'), 1),
                withOrig(paymentOutput('ABCD', '1'), 2),
                paymentOutput('DCBA', '3'),
                paymentOutput('DEAD', '4'),
            ],
        },
    ])('$description', ({ outputs, origOutputs, expected }) => {
        expect(restoreOrigOutputsOrder(outputs, origOutputs, 'txid')).toEqual(expected);
    });
});
