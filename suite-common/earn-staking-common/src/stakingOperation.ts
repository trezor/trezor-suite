import { z } from '@trezor/zod';

import { stakingAmountSchema } from './stakingAmount';

export const STAKING_OPERATIONS = [
    'stake',
    'unstake',
    'withdraw',
    'claim',
    'vote',
    'redelegate',
] as const;

export const stakingOperationSchema = z.enum(STAKING_OPERATIONS);

export type StakingOperation = z.infer<typeof stakingOperationSchema>;

export const STAKING_STEP_KINDS = [
    'stake',
    'approve',
    'unstake',
    'withdraw',
    'claim',
    'freeze',
    'vote',
    'delegate',
    'deregister',
] as const;

export const stakingStepKindSchema = z.enum(STAKING_STEP_KINDS);

export type StakingStepKind = z.infer<typeof stakingStepKindSchema>;

// The record is the `allocation` option kind: an address to an amount in base units. The Tron votes
// are one, in sun as the read model stores voting power, so 3,000,000 sun is 3 votes; the Tron kit
// converts them to the whole votes the contract takes and refuses an amount that is no whole vote.
export const stakingOptionValueSchema = z.union([
    z.boolean(),
    z.number(),
    z.string(),
    z.array(z.string()).readonly(),
    z.record(z.string(), stakingAmountSchema),
]);

export type StakingOptionValue = z.infer<typeof stakingOptionValueSchema>;

export const stakingOperationOptionsSchema = z.record(z.string(), stakingOptionValueSchema);

export type StakingOperationOptions = z.infer<typeof stakingOperationOptionsSchema>;
