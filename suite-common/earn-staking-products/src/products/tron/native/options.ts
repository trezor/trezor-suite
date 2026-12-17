import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingOperationOptions,
    type StakingOptionValue,
    TRON_RESOURCE_OPTION_KEY,
    TRON_SUN_PER_VOTE,
    type TronResource,
    type TronVoteAllocation,
} from '@suite-common/earn-staking-common';
import { tronAddressToHex } from '@trezor/network-tron/utils';
import { BigNumber } from '@trezor/utils';

import { TRON_MAX_VOTED_REPRESENTATIVES } from './constants';
import { tronVoteAllocationRecordSchema } from './types';
import { isTronResource, toWholeVotes } from './utils';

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

export const getTronVoteTotal = (allocation: readonly TronVoteAllocation[]): number =>
    allocation.reduce((sum, { votes }) => sum + votes, 0);

export const parseTronVoteAllocation = (
    value: StakingOptionValue | undefined,
): TronVoteAllocation[] => {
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

        if (!new BigNumber(sun).mod(TRON_SUN_PER_VOTE).isZero()) {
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
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.tooManyRepresentatives);
    }

    return allocation;
};
