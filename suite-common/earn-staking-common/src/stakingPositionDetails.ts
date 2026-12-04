import {
    Boolean,
    String,
    array,
    createType,
    discriminatedUnion,
    err,
    literal,
    nullOr,
    object,
    ok,
    union,
} from '@evolu/common';

import { NonEmptyString, NonNegativeInteger, Timestamp } from './primitiveSchemas';
import { StakingAmount } from './stakingAmount';

export const SOLANA_STAKE_ACCOUNT_STATUSES = [
    'inactive',
    'activating',
    'active',
    'deactivating',
    'deactivated',
] as const;

export const SolanaStakeAccountStatus = union(...SOLANA_STAKE_ACCOUNT_STATUSES);

export type SolanaStakeAccountStatus = typeof SolanaStakeAccountStatus.Output;

export const SolanaStakeAccount = object({
    status: SolanaStakeAccountStatus,
    stake: StakingAmount,
    rentExemptReserve: StakingAmount,
    activationEpoch: nullOr(NonNegativeInteger),
});

export type SolanaStakeAccount = typeof SolanaStakeAccount.Output;

// Bech32 is case-insensitive; the contract keeps the lowercase form the provider identities use.
export const CardanoPoolId = createType(
    'CardanoPoolId',
    String,
    value =>
        /^pool1[02-9ac-hj-np-z]+$/.test(value)
            ? ok(value)
            : err({ type: 'CardanoPoolId' as const, value }),
    () => 'The value is not a lowercase Cardano pool id.',
);

/**
 * The DRep as the backend reports it: `id` may be a legacy CIP-105 or a CIP-129 bech32 id, or one
 * of the predefined `drep_always_*` options. Compare it only after normalizing with `hasScript`.
 * Like the pool id, it is display data and never a certificate input; a write kit takes the DRep
 * from the user's choice or omits the certificate.
 */
export const CardanoDrep = object({
    id: NonEmptyString,
    hasScript: Boolean,
});

export type CardanoDrep = typeof CardanoDrep.Output;

export const TronResourceAmounts = object({
    energy: StakingAmount,
    bandwidth: StakingAmount,
});

export type TronResourceAmounts = typeof TronResourceAmounts.Output;

export const StakingPositionDetails = discriminatedUnion(
    'kind',
    object({
        kind: literal('solana-stake-accounts'),
        epoch: nullOr(NonNegativeInteger),
        stakeAccounts: array(SolanaStakeAccount),
    }),
    object({
        kind: literal('cardano-delegation'),
        poolId: nullOr(CardanoPoolId),
        drep: nullOr(CardanoDrep),
    }),
    object({
        kind: literal('tron-staking'),
        frozen: TronResourceAmounts,
        delegated: TronResourceAmounts,
        votingPower: StakingAmount,
        unallocatedVotingPower: StakingAmount,
        rewardClaimAvailableAt: nullOr(Timestamp),
    }),
);

export type StakingPositionDetails = typeof StakingPositionDetails.Output;
