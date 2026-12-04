import { Boolean, Number, String, array, record, union } from '@evolu/common';

export const STAKING_OPERATIONS = [
    'stake',
    'unstake',
    'withdraw',
    'claim',
    'vote',
    'redelegate',
] as const;

export const StakingOperation = union(...STAKING_OPERATIONS);

export type StakingOperation = typeof StakingOperation.Output;

export const STAKING_STEP_KINDS = [
    'stake',
    'unstake',
    'withdraw',
    'claim',
    'freeze',
    'vote',
    'delegate',
    'deregister',
] as const;

export const StakingStepKind = union(...STAKING_STEP_KINDS);

export type StakingStepKind = typeof StakingStepKind.Output;

export const StakingOptionValue = union(Boolean, Number, String, array(String));

export type StakingOptionValue = typeof StakingOptionValue.Output;

export const StakingOperationOptions = record(String, StakingOptionValue);

export type StakingOperationOptions = typeof StakingOperationOptions.Output;
