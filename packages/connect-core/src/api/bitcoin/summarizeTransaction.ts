import type { BitcoinNetworkInfo } from '@trezor/connect-common';
import { TypedError } from '@trezor/connect-common/src/constants/errors';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import { getTransactionVbytes } from './transactionBytes';

type SummarizeTransactionParams = {
    inputs: PROTO.TxInputType[];
    outputs: PROTO.TxOutputType[];
    coinInfo: BitcoinNetworkInfo;
};

/** What a transaction of final inputs and outputs spends, its fee and its size. */
export const summarizeTransaction = ({ inputs, outputs, coinInfo }: SummarizeTransactionParams) => {
    const sum = (prev: bigint, cur: { amount: string | number }) => prev + BigInt(cur.amount);
    const sumOfInputs = inputs.reduce(sum, BigInt(0));
    const sumOfOutputs = outputs.reduce(sum, BigInt(0));
    // An output of the account, given by its path, returns to it.
    const totalSpent = outputs.filter(output => !output.address_n).reduce(sum, BigInt(0));

    const fee = sumOfInputs - sumOfOutputs;
    if (fee <= 0n) {
        throw TypedError('Method_InvalidParameter', `Transaction fee is non-positive`);
    }
    const bytes = getTransactionVbytes(inputs, outputs, coinInfo);
    if (!bytes) {
        throw TypedError('Method_InvalidParameter', `Invalid transaction size`);
    }
    const feePerByte = Number(fee) / bytes;

    return {
        totalSpent: (totalSpent + fee).toString(),
        fee: fee.toString(),
        feePerByte: feePerByte.toString(),
        bytes,
        inputs,
        outputs,
        outputsPermutation: Array.from(outputs.keys()),
    };
};
