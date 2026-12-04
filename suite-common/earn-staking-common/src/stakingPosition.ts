import {
    String,
    array,
    discriminatedUnion,
    literal,
    nullOr,
    object,
    optional,
    undefinedOr,
    union,
} from '@evolu/common';

import { NonEmptyString, Timestamp } from './primitiveSchemas';
import { StakingAmount } from './stakingAmount';
import { StakingOperation } from './stakingOperation';
import { StakingPositionDetails } from './stakingPositionDetails';
import { StakingProductId } from './stakingProductId';
import { StakingProviderId } from './stakingProvider';

export const STAKING_POSITION_STATUSES = [
    'activating',
    'active',
    'deactivating',
    'inactive',
] as const;

/**
 * `locked`: the position's amounts are held outside `account.balance`, as in a pool contract or a
 * stake account. `liquid`: they are already part of `account.balance`, as Cardano delegation is,
 * so they must never be added to it.
 */
export const STAKING_POSITION_LOCKUPS = ['locked', 'liquid'] as const;

export const StakingPositionWarning = discriminatedUnion(
    'code',
    object({ code: literal('outdated-provider'), providerId: StakingProviderId }),
    object({ code: literal('missing-drep') }),
    object({ code: literal('no-stake-pool') }),
);

export type StakingPositionWarning = typeof StakingPositionWarning.Output;

export type StakingPositionWarningCode = StakingPositionWarning['code'];

export const StakingPositionBalances = object({
    staked: StakingAmount,
    pending: StakingAmount,
    unstaking: StakingAmount,
    withdrawable: StakingAmount,
    rewards: StakingAmount,
});

export type StakingPositionBalances = typeof StakingPositionBalances.Output;

export const StakingPositionUnlock = object({
    amount: StakingAmount,
    availableAt: nullOr(Timestamp),
});

export type StakingPositionUnlock = typeof StakingPositionUnlock.Output;

export const StakingPositionActivation = object({
    amount: StakingAmount,
    /** When the wait began, for example when the stake mined; null when unknown. */
    startedAt: nullOr(Timestamp),
    availableAt: nullOr(Timestamp),
});

export type StakingPositionActivation = typeof StakingPositionActivation.Output;

export const StakingPositionTarget = object({
    address: NonEmptyString,
    providerId: StakingProviderId,
    name: optional(undefinedOr(String)),
    amount: StakingAmount,
});

export type StakingPositionTarget = typeof StakingPositionTarget.Output;

export const StakingPositionPendingTransaction = object({
    txid: NonEmptyString,
    operation: StakingOperation,
});

export type StakingPositionPendingTransaction = typeof StakingPositionPendingTransaction.Output;

export const StakingPosition = object({
    productId: StakingProductId,
    status: union(...STAKING_POSITION_STATUSES),
    lockup: union(...STAKING_POSITION_LOCKUPS),
    balances: StakingPositionBalances,
    activations: array(StakingPositionActivation),
    unlocks: array(StakingPositionUnlock),
    targets: array(StakingPositionTarget),
    operations: array(StakingOperation),
    pendingTransactions: array(StakingPositionPendingTransaction),
    warnings: array(StakingPositionWarning),
    details: nullOr(StakingPositionDetails),
    /** When the position changes without new account data, as when an unlock or a claim cooldown ends. */
    revalidateAt: nullOr(Timestamp),
});

export type StakingPosition = typeof StakingPosition.Output;
