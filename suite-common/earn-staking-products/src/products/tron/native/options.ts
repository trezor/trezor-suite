import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingAmount,
    type StakingOperationOptions,
    type StakingOptionValue,
} from '@suite-common/earn-staking-common';
import { tronAddressToHex } from '@trezor/network-tron/utils';
import { BigNumber } from '@trezor/utils';

import {
    TRON_MAX_VOTED_REPRESENTATIVES,
    TRON_RESOURCE_OPTION_KEY,
    TRON_VOTES_OPTION_KEY,
    TRON_VOTE_SUN,
} from './constants';
import {
    type TronResource,
    type TronVoteAllocationRecord,
    tronVoteAllocationRecordSchema,
} from './types';
import { isTronResource } from './utils';
import { toStakingAmount } from '../../../utils/stakingAmounts';

/** A representative and the whole votes given to it, one per frozen TRX. */
export type TronVoteAllocation = {
    address: string;
    votes: number;
};

export const toTronResourceOptions = (resource: TronResource): StakingOperationOptions => ({
    [TRON_RESOURCE_OPTION_KEY]: resource,
});

export const toTronVoteAllocationRecord = (
    allocation: readonly TronVoteAllocation[],
): TronVoteAllocationRecord =>
    Object.fromEntries(
        allocation.map(({ address, votes }) => [
            address,
            toStakingAmount(new BigNumber(votes).times(TRON_VOTE_SUN)),
        ]),
    );

export const toTronVoteOptions = (
    allocation: readonly TronVoteAllocation[],
): StakingOperationOptions => ({
    [TRON_VOTES_OPTION_KEY]: toTronVoteAllocationRecord(allocation),
});

export const hasUnknownTronOptions = (
    options: StakingOperationOptions,
    knownKeys: readonly string[],
): boolean => Object.keys(options).some(key => !knownKeys.includes(key));

export type TronResourceChoice =
    { kind: 'resource'; resource: TronResource } | { kind: 'absent' } | { kind: 'invalid' };

export const getTronResourceChoice = (options: StakingOperationOptions): TronResourceChoice => {
    const value = options[TRON_RESOURCE_OPTION_KEY];

    if (value === undefined) {
        return { kind: 'absent' };
    }

    if (!isTronResource(value)) {
        return { kind: 'invalid' };
    }

    return { kind: 'resource', resource: value };
};

export const toWholeVotes = (sun: StakingAmount): number =>
    new BigNumber(sun).dividedToIntegerBy(TRON_VOTE_SUN).toNumber();

type ParseTronVoteAllocationParams = {
    value: StakingOptionValue | undefined;
    /** In sun, as the position reports it. */
    votingPower: StakingAmount;
};

export const parseTronVoteAllocation = ({
    value,
    votingPower,
}: ParseTronVoteAllocationParams): TronVoteAllocation[] => {
    if (value === undefined) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.votesRequired);
    }

    const record = tronVoteAllocationRecordSchema.safeParse(value);

    if (!record.success) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidVoteAllocation);
    }

    const allocation = Object.entries(record.data).flatMap(([address, sun]) => {
        if (tronAddressToHex(address) === null) {
            throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidAddress);
        }

        if (!new BigNumber(sun).mod(TRON_VOTE_SUN).isZero()) {
            throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.voteNotWhole);
        }

        const votes = toWholeVotes(sun);

        if (votes <= 0) return [];

        return [{ address, votes }];
    });

    if (allocation.length === 0) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.votesRequired);
    }

    if (allocation.length > TRON_MAX_VOTED_REPRESENTATIVES) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.tooManyVotes);
    }

    const total = allocation.reduce((sum, { votes }) => sum + votes, 0);

    if (total > toWholeVotes(votingPower)) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.votesAboveVotingPower);
    }

    return allocation;
};
