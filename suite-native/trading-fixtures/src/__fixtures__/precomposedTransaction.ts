import {
    type PrecomposedLevels,
    type PrecomposedTransactionFinal,
} from '@trezor/network-module-suite-common-types';
import { typedObjectTransformValues } from '@trezor/utils';

export const createPrecomposedTxFinal = (
    overrides: Partial<PrecomposedTransactionFinal> = {},
): PrecomposedTransactionFinal => ({
    type: 'final',
    totalSpent: '1000433210428000',
    fee: '433210428000',
    feePerByte: '1',
    feeLimit: '11000',
    estimatedFeeLimit: '11000',
    bytes: 250,
    inputs: [],
    outputs: [],
    outputsPermutation: [],
    ...overrides,
});

export const createPrecomposedLevels = (
    levels: Record<string, Partial<PrecomposedTransactionFinal>>,
): PrecomposedLevels =>
    typedObjectTransformValues(levels, value => createPrecomposedTxFinal(value));
