import { String, regex } from '@evolu/common';

export const StakingAmount = regex('StakingAmount', /^\d+$/)(String);

export type StakingAmount = typeof StakingAmount.Output;

export const ZERO_STAKING_AMOUNT = StakingAmount.orThrow('0');
