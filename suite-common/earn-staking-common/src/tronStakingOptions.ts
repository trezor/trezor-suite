import { BigNumber, isArrayMember } from '@trezor/utils';
import { z } from '@trezor/zod';

import { type StakingAmount, stakingAmountSchema } from './stakingAmount';
import type { StakingOperationOptions } from './stakingOperation';

export const TRON_RESOURCES = ['energy', 'bandwidth'] as const;

export type TronResource = (typeof TRON_RESOURCES)[number];

export const TRON_RESOURCE_OPTION_KEY = 'resource';
export const TRON_VOTES_OPTION_KEY = 'votes';

// One vote per frozen TRX; the allocation option carries the votes in sun.
export const TRON_SUN_PER_VOTE = 1_000_000;

// What a freeze leaves on the balance, in sun, for the fee of the vote that follows it. Kept
// here, where the freeze form reads it for the amount it names beside Max.
export const TRON_STAKE_RESERVE = stakingAmountSchema.parse('500000');

// The firmware refuses a VoteWitnessContract naming more representatives; the chain allows 30.
export const TRON_MAX_VOTED_REPRESENTATIVES = 9;

// The chain refuses an unstake while this many are still unlocking.
export const TRON_MAX_PENDING_UNSTAKES = 32;

/** A representative and the whole votes given to it, one per frozen TRX. */
export type TronVoteAllocation = {
    address: string;
    votes: number;
};

/** The vote allocation as the option carries it: the representative's address to its votes in sun. */
export const tronVoteAllocationRecordSchema = z.record(z.string(), stakingAmountSchema);

export type TronVoteAllocationRecord = z.infer<typeof tronVoteAllocationRecordSchema>;

// Built here, where a form may import them; the Tron product parses them and checks the position.
export const toTronResourceOptions = (resource: TronResource): StakingOperationOptions => ({
    [TRON_RESOURCE_OPTION_KEY]: resource,
});

export const toTronVoteAllocationRecord = (
    allocation: readonly TronVoteAllocation[],
): Record<string, StakingAmount> =>
    Object.fromEntries(
        allocation.map(({ address, votes }) => [
            address,
            stakingAmountSchema.parse(new BigNumber(votes).times(TRON_SUN_PER_VOTE).toFixed()),
        ]),
    );

export const toTronVoteOptions = (
    allocation: readonly TronVoteAllocation[],
): StakingOperationOptions => ({
    [TRON_VOTES_OPTION_KEY]: toTronVoteAllocationRecord(allocation),
});

export const getTronResourceOption = (options: StakingOperationOptions): TronResource | null => {
    const resource = options[TRON_RESOURCE_OPTION_KEY];

    if (typeof resource !== 'string') {
        return null;
    }

    if (!isArrayMember(resource, TRON_RESOURCES)) {
        return null;
    }

    return resource;
};

export const getTronVoteAllocation = (options: StakingOperationOptions): TronVoteAllocation[] => {
    const record = tronVoteAllocationRecordSchema.safeParse(options[TRON_VOTES_OPTION_KEY]);

    if (!record.success) return [];

    return Object.entries(record.data).flatMap(([address, sun]) => {
        const votes = new BigNumber(sun)
            .div(TRON_SUN_PER_VOTE)
            .integerValue(BigNumber.ROUND_FLOOR)
            .toNumber();

        if (votes <= 0) {
            return [];
        }

        return [{ address, votes }];
    });
};
