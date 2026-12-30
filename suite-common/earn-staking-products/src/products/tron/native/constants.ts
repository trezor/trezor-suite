import { type StakingOperation } from '@suite-common/earn-staking-common';

export const TRON_UNFREEZE_DELAY_DAYS = 14;

export const TRON_STAKING_MIN_FIRMWARE = '2.12.2';

export const TRON_STAKING_OPERATIONS_BY_CONTRACT_TYPE: Partial<Record<string, StakingOperation>> = {
    FreezeBalanceContract: 'stake',
    FreezeBalanceV2Contract: 'stake',
    UnfreezeBalanceContract: 'unstake',
    UnfreezeBalanceV2Contract: 'unstake',
    VoteWitnessContract: 'vote',
    WithdrawExpireUnfreezeContract: 'withdraw',
    WithdrawBalanceContract: 'claim',
};
