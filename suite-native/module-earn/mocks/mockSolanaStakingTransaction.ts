import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

const feeLamports = '5000';

export const mockSolanaStakingTransaction = (
    address: string,
    amountLamports = '1000000001',
): PrecomposedTransactionFinal => ({
    type: 'final',
    feeLimit: '200000',
    feePerByte: '100000',
    fee: feeLamports,
    totalSpent: new BigNumber(amountLamports).plus(feeLamports).toString(),
    outputs: [{ address, amount: amountLamports }],
    bytes: 0,
    inputs: [],
    outputsPermutation: [0],
});
