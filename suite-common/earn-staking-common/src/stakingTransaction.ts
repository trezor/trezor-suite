import type { AccountTransaction } from '@trezor/connect-common';

// The internal transfers show what a pool contract paid out within the transaction, as an instant
// fill of an Ethereum stake or unstake. The details say who signed it, which the EVM nonce walk
// needs: the type is a display label that a stranger's transaction can carry too.
export type StakingTransaction = Pick<
    AccountTransaction,
    | 'txid'
    | 'type'
    | 'blockHeight'
    | 'blockTime'
    | 'details'
    | 'internalTransfers'
    | 'ethereumSpecific'
    | 'solanaSpecific'
    | 'cardanoSpecific'
    | 'tronSpecific'
>;

export const isPendingStakingTransaction = ({
    blockHeight,
    solanaSpecific,
}: StakingTransaction): boolean => {
    if (solanaSpecific?.status === 'confirmed') return false;

    return !blockHeight || blockHeight < 0;
};
