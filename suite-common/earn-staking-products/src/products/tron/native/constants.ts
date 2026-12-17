import { type StakingOperation, stakingAmountSchema } from '@suite-common/earn-staking-common';

export const TRON_UNFREEZE_DELAY_DAYS = 14;

// The firmware refuses a VoteWitnessContract naming more representatives; the chain allows 30.
export const TRON_MAX_VOTED_REPRESENTATIVES = 9;

// The chain refuses an unstake while this many are still unlocking.
export const TRON_MAX_PENDING_UNSTAKES = 32;

// The legacy isTronClaimSupported gate: WithdrawBalanceContract needs this firmware.
export const TRON_STAKING_MIN_FIRMWARE = '2.12.2';

// TRON_STAKING_RESERVE, which the legacy freeze form keeps on Max.
export const TRON_STAKE_RESERVE = stakingAmountSchema.parse('500000');

export const TRON_STAKING_OPERATIONS_BY_CONTRACT_TYPE: Partial<Record<string, StakingOperation>> = {
    FreezeBalanceContract: 'stake',
    FreezeBalanceV2Contract: 'stake',
    UnfreezeBalanceContract: 'unstake',
    UnfreezeBalanceV2Contract: 'unstake',
    VoteWitnessContract: 'vote',
    WithdrawExpireUnfreezeContract: 'withdraw',
    WithdrawBalanceContract: 'claim',
};
