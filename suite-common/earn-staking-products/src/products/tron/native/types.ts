import {
    Number,
    String,
    Unknown,
    array,
    createType,
    err,
    object,
    ok,
    record,
} from '@evolu/common';

import {
    type StakingAmount,
    type StakingProvider,
    type TronResourceAmounts,
} from '@suite-common/earn-staking-common';
import { tronAddressToBytes } from '@trezor/network-tron/utils';

import { type TRON_RESOURCES } from './constants';

export type TronResource = (typeof TRON_RESOURCES)[number];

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

// The staking info comes from the account's Tron backend and may carry more fields than the ones read.
const AnyFields = record(String, Unknown);

export const TronStakingLists = object(
    {
        unstakingBatches: array(Unknown),
        votes: array(Unknown),
    },
    AnyFields,
);

export const TronUnstakingBatch = object({ amount: String, expireTime: Number }, AnyFields);

export const TronVote = object(
    {
        address: createType(
            'TronAddress',
            String,
            address =>
                tronAddressToBytes(address) !== null
                    ? ok(address)
                    : err({ type: 'TronAddress' as const, value: address }),
            () => 'The value is not a Tron address.',
        ),
        voteCount: String,
    },
    AnyFields,
);
