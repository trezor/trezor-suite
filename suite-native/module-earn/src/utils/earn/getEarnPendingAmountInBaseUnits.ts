import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { getSolanaPrecomposedNetAmount } from '../staking/getSolanaPrecomposedNetAmount';

type GetEarnPendingAmountInBaseUnitsParams = {
    fallbackAmountInBaseUnits: string;
    isSolanaStaking: boolean;
    precomposedTransaction: Pick<PrecomposedTransactionFinal, 'totalSpent' | 'fee'> | undefined;
};

export const getEarnPendingAmountInBaseUnits = ({
    fallbackAmountInBaseUnits,
    isSolanaStaking,
    precomposedTransaction,
}: GetEarnPendingAmountInBaseUnitsParams) =>
    isSolanaStaking && precomposedTransaction
        ? getSolanaPrecomposedNetAmount(precomposedTransaction)
        : fallbackAmountInBaseUnits;
