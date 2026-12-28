import { BigNumber } from '@trezor/utils';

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

/** A representative and the whole votes given to it, one per frozen TRX. */
export type TronVoteAllocation = {
    address: string;
    votes: number;
};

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
