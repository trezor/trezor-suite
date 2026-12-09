import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

export const getSolanaPrecomposedNetAmount = (
    precomposedTransaction: Pick<PrecomposedTransactionFinal, 'totalSpent' | 'fee'>,
) => new BigNumber(precomposedTransaction.totalSpent).minus(precomposedTransaction.fee).toFixed(0);
