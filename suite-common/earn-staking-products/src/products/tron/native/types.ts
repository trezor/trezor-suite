import {
    type StakingAmount,
    type StakingProvider,
    type StakingStep,
    type TronResourceAmounts,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { tronAddressToBytes } from '@trezor/network-tron/utils';
import { z } from '@trezor/zod';

import { TRON_RESOURCES } from './constants';

export type TronResource = (typeof TRON_RESOURCES)[number];

/** The vote allocation as the option carries it: the representative's address to its votes in sun. */
export const tronVoteAllocationRecordSchema = z.record(z.string(), stakingAmountSchema);

export type TronVoteAllocationRecord = z.infer<typeof tronVoteAllocationRecordSchema>;

export const tronStepPayloadSchema = z.discriminatedUnion('kind', [
    z.strictObject({
        kind: z.literal('freeze'),
        amount: stakingAmountSchema,
        resource: z.enum(TRON_RESOURCES),
    }),
    // The stake plan's vote takes its allocation when it is composed, once the freeze confirmed.
    z.strictObject({ kind: z.literal('vote'), votes: tronVoteAllocationRecordSchema.nullable() }),
    z.strictObject({
        kind: z.literal('unstake'),
        amount: stakingAmountSchema,
        resource: z.enum(TRON_RESOURCES),
    }),
    z.strictObject({ kind: z.literal('withdraw') }),
    z.strictObject({ kind: z.literal('claim') }),
]);

export type TronStepPayload = z.infer<typeof tronStepPayloadSchema>;

export const parseTronStepPayload = (step: StakingStep): TronStepPayload =>
    tronStepPayloadSchema.parse(step.payload);

export type TronSuperRepresentative = {
    address: string;
    provider: StakingProvider;
};

export type ParsedTronUnstakingBatch = {
    amount: StakingAmount;
    availableAt: number;
};

export type ParsedTronVote = {
    address: string;
    amount: StakingAmount;
};

export type ParsedTronStakingInfo = {
    frozen: StakingAmount;
    staked: StakingAmount;
    frozenByResource: TronResourceAmounts;
    delegatedByResource: TronResourceAmounts;
    votingPower: StakingAmount;
    unstakingBatches: readonly ParsedTronUnstakingBatch[];
    votes: readonly ParsedTronVote[];
    unallocatedVotingPower: StakingAmount;
    unclaimedReward: StakingAmount;
    rewardClaimAvailableAt: number | null;
};

export const tronStakingListsSchema = z.object({
    unstakingBatches: z.array(z.unknown()),
    votes: z.array(z.unknown()),
});

export const tronUnstakingBatchSchema = z.object({ amount: z.string(), expireTime: z.number() });

export const tronVoteSchema = z.object({
    address: z.string().refine(address => tronAddressToBytes(address) !== null),
    voteCount: z.string(),
});
