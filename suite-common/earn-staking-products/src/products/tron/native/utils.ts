import {
    type GetTransactionsParams,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    type StakingAmount,
    type StakingOperation,
    type StakingOptionValue,
    type StakingPosition,
    type StakingPositionBalances,
    type StakingPositionTarget,
    type StakingPositionUnlock,
    type StakingProductLimits,
    type StakingProductTransactions,
    type StakingProvider,
    type StakingTransaction,
    TRON_RESOURCES,
    TRON_SUN_PER_VOTE,
    type TronResource,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber, getOwnValue } from '@trezor/utils';

import {
    TRON_MAX_PENDING_UNSTAKES,
    TRON_STAKE_RESERVE,
    TRON_STAKING_OPERATIONS_BY_CONTRACT_TYPE,
} from './constants';
import {
    type ParsedTronStakingInfo,
    type ParsedTronUnstakingBatch,
    type ParsedTronVote,
    type TronStepPayload,
    type TronSuperRepresentative,
    tronStakingListsSchema,
    tronUnstakingBatchSchema,
    tronVoteSchema,
} from './types';
import { externalProvider } from '../../../providers/external';
import { getStakingPositionTransactions } from '../../../utils/getStakingPositionTransactions';
import {
    ZERO_STAKING_AMOUNT,
    isPositiveStakingAmount,
    sumStakingAmounts,
    toStakingAmount,
} from '../../../utils/stakingAmounts';

export const isTronResource = (value: StakingOptionValue): value is TronResource =>
    TRON_RESOURCES.some(resource => resource === value);

type GetTronSuperRepresentativesParams = {
    networkSymbol: NetworkSymbol;
    providers: readonly StakingProvider[];
};

export const getTronSuperRepresentatives = ({
    networkSymbol,
    providers,
}: GetTronSuperRepresentativesParams): readonly TronSuperRepresentative[] =>
    providers.flatMap(provider => {
        if (provider.status !== 'active') return [];

        const identities = provider.identities[networkSymbol];

        if (!identities) return [];

        return identities.map(address => ({ address, provider }));
    });

const TRON_DECIMALS = 6;
const TRON_REWARD_CLAIM_COOLDOWN_MS = 24 * 60 * 60 * 1000;

const parseSun = (value: string): StakingAmount | null => {
    const result = stakingAmountSchema.safeParse(value);

    return result.success ? result.data : null;
};

const toSun = (trx: BigNumber): StakingAmount | null =>
    trx.isFinite() ? parseSun(trx.shiftedBy(TRON_DECIMALS).toFixed()) : null;

// Blockbook reports votes and voting power in TRX; positions keep every amount in sun.
const parseTrxAsSun = (value: string) => toSun(new BigNumber(value));

// Tron counts votes in whole TRX.
const parseVotingPower = (value: string) =>
    toSun(new BigNumber(value).integerValue(BigNumber.ROUND_FLOOR));

const toMilliseconds = (seconds: number) => Math.round(seconds * 1000);

type GetParsedTronStakingInfoParams = {
    account: StakingAccount;
};

// A malformed vote or batch is left out; a malformed core amount or list leaves the
// account without a position instead of failing the sync of the whole account.
export const getParsedTronStakingInfo = ({
    account,
}: GetParsedTronStakingInfoParams): ParsedTronStakingInfo | null => {
    const stakingInfo = account.misc?.tronResources?.stakingInfo;

    if (stakingInfo === undefined) return null;

    const lists = tronStakingListsSchema.safeParse(stakingInfo);

    if (!lists.success) return null;

    const frozen = parseSun(stakingInfo.stakedBalance);
    const frozenEnergy = parseSun(stakingInfo.stakedBalanceEnergy);
    const frozenBandwidth = parseSun(stakingInfo.stakedBalanceBandwidth);
    const delegatedEnergy = parseSun(stakingInfo.delegatedBalanceEnergy);
    const delegatedBandwidth = parseSun(stakingInfo.delegatedBalanceBandwidth);
    const votingPower = parseVotingPower(stakingInfo.totalVotingPower);
    const unallocatedVotingPower = parseTrxAsSun(stakingInfo.availableVotingPower);
    const unclaimedReward = parseSun(stakingInfo.unclaimedReward);

    if (
        frozen === null ||
        frozenEnergy === null ||
        frozenBandwidth === null ||
        delegatedEnergy === null ||
        delegatedBandwidth === null ||
        votingPower === null ||
        unallocatedVotingPower === null ||
        unclaimedReward === null
    ) {
        return null;
    }

    const unstakingBatches = lists.data.unstakingBatches.flatMap(value => {
        const batch = tronUnstakingBatchSchema.safeParse(value);
        const amount = batch.success ? parseSun(batch.data.amount) : null;

        return batch.success && amount !== null
            ? [{ amount, availableAt: toMilliseconds(batch.data.expireTime) }]
            : [];
    });

    const votes = lists.data.votes
        .flatMap(value => {
            const vote = tronVoteSchema.safeParse(value);
            const amount = vote.success ? parseTrxAsSun(vote.data.voteCount) : null;

            return vote.success && amount !== null ? [{ address: vote.data.address, amount }] : [];
        })
        .filter(
            ({ address }, index, parsedVotes) =>
                parsedVotes.findIndex(vote => vote.address === address) === index,
        );

    const frozenByResource = { energy: frozenEnergy, bandwidth: frozenBandwidth };
    const delegatedByResource = { energy: delegatedEnergy, bandwidth: delegatedBandwidth };

    const rewardClaimAvailableAt =
        stakingInfo.latestWithdrawTime > 0
            ? toMilliseconds(stakingInfo.latestWithdrawTime) + TRON_REWARD_CLAIM_COOLDOWN_MS
            : null;

    // Delegating moves TRX out of the account's frozen balance; it stays locked and still votes.
    const staked = sumStakingAmounts([frozen, delegatedEnergy, delegatedBandwidth]);

    return {
        frozen,
        staked,
        frozenByResource,
        delegatedByResource,
        votingPower,
        unstakingBatches,
        votes,
        unallocatedVotingPower,
        unclaimedReward,
        rewardClaimAvailableAt,
    };
};

type IsPositionOperationAvailableParams = {
    operation: StakingOperation;
    balances: StakingPositionBalances;
    frozen: StakingAmount;
    rewardClaimAvailableAt: number | null;
    nowMs: number;
};

const isPositionOperationAvailable = ({
    operation,
    balances,
    frozen,
    rewardClaimAvailableAt,
    nowMs,
}: IsPositionOperationAvailableParams): boolean => {
    switch (operation) {
        case 'stake':
            return true;
        case 'unstake':
            return isPositiveStakingAmount(frozen);
        case 'vote':
            return isPositiveStakingAmount(balances.staked);
        case 'withdraw':
            return isPositiveStakingAmount(balances.withdrawable);
        case 'claim':
            return (
                isPositiveStakingAmount(balances.rewards) &&
                (rewardClaimAvailableAt === null || rewardClaimAvailableAt <= nowMs)
            );
        case 'redelegate':
            return false;
        default:
            return exhaustive(operation);
    }
};

type GetPositionBalancesParams = {
    stakingInfo: ParsedTronStakingInfo;
    pendingBatches: ParsedTronUnstakingBatch[];
    expiredBatches: ParsedTronUnstakingBatch[];
};

export const getPositionBalances = ({
    stakingInfo,
    pendingBatches,
    expiredBatches,
}: GetPositionBalancesParams): StakingPositionBalances => {
    const { staked } = stakingInfo;
    const rewards = stakingInfo.unclaimedReward;

    const unstaking = sumStakingAmounts(pendingBatches.map(({ amount }) => amount));
    const withdrawable = sumStakingAmounts(expiredBatches.map(({ amount }) => amount));

    const pending = ZERO_STAKING_AMOUNT;

    return { staked, pending, unstaking, withdrawable, rewards };
};

type GetPositionOperationsParams = {
    operations: readonly StakingOperation[];
    balances: StakingPositionBalances;
    stakingInfo: ParsedTronStakingInfo;
    nowMs: number;
};

export const getPositionOperations = ({
    operations,
    balances,
    stakingInfo,
    nowMs,
}: GetPositionOperationsParams): StakingOperation[] =>
    operations.filter(operation =>
        isPositionOperationAvailable({
            operation,
            balances,
            frozen: stakingInfo.frozen,
            rewardClaimAvailableAt: stakingInfo.rewardClaimAvailableAt,
            nowMs,
        }),
    );

// The contract type of a transaction tells the operation; a transfer or a call elsewhere stakes
// nothing.
export const getTronStakingOperation = ({
    tronSpecific,
}: StakingTransaction): StakingOperation | undefined => {
    const contractType = tronSpecific?.contractType;

    return contractType === undefined
        ? undefined
        : getOwnValue(TRON_STAKING_OPERATIONS_BY_CONTRACT_TYPE, contractType);
};

type GetPositionTargetsParams = {
    votes: readonly ParsedTronVote[];
    superRepresentatives: readonly TronSuperRepresentative[];
};

export const getTronRepresentativeProvider = (
    superRepresentatives: readonly TronSuperRepresentative[],
    address: string,
): StakingProvider =>
    superRepresentatives.find(candidate => candidate.address === address)?.provider ??
    externalProvider;

export const getPositionTargets = ({
    votes,
    superRepresentatives,
}: GetPositionTargetsParams): StakingPositionTarget[] =>
    votes
        .filter(({ amount }) => isPositiveStakingAmount(amount))
        .map(({ address, amount }) => {
            const provider = getTronRepresentativeProvider(superRepresentatives, address);

            return {
                address,
                providerId: provider.id,
                ...(provider.status === 'external' || provider.name === undefined
                    ? {}
                    : { name: provider.name }),
                amount,
            };
        });

type GetPositionUnlocksParams = {
    pendingBatches: ParsedTronUnstakingBatch[];
};

export const getPositionUnlocks = ({
    pendingBatches,
}: GetPositionUnlocksParams): StakingPositionUnlock[] =>
    pendingBatches.map(({ amount, availableAt }) => ({ amount, availableAt }));

const getTronDetails = (position: StakingPosition | null) =>
    position?.details?.kind === 'tron-staking' ? position.details : null;

const isOperationOffered = (position: StakingPosition | null, operation: StakingOperation) =>
    position?.operations.includes(operation) === true;

/** The TRX frozen for the resource, which an unstake is bounded by. */
export const getTronUnstakableAmount = (
    position: StakingPosition | null,
    resource: TronResource,
): StakingAmount | null =>
    isOperationOffered(position, 'unstake')
        ? (getTronDetails(position)?.frozen[resource] ?? null)
        : null;

/** The chain refuses an unstake while the most it holds are still unlocking. */
export const isTronUnstakeLimitReached = (position: StakingPosition | null): boolean =>
    (position?.unlocks.length ?? 0) >= TRON_MAX_PENDING_UNSTAKES;

/** The voting power a vote allocates, in sun. */
export const getTronVotingPower = (position: StakingPosition | null): StakingAmount | null =>
    isOperationOffered(position, 'vote') ? (getTronDetails(position)?.votingPower ?? null) : null;

/** What a withdrawal brings in: the unstakes that have unlocked. */
export const getTronWithdrawableAmount = (
    position: StakingPosition | null,
): StakingAmount | null => {
    const withdrawable = position?.balances.withdrawable;

    return isOperationOffered(position, 'withdraw') &&
        withdrawable !== undefined &&
        isPositiveStakingAmount(withdrawable)
        ? withdrawable
        : null;
};

/** What a claim brings in: the reward, once its cooldown passed. */
export const getTronClaimableReward = (position: StakingPosition | null): StakingAmount | null => {
    const rewards = position?.balances.rewards;

    return isOperationOffered(position, 'claim') &&
        rewards !== undefined &&
        isPositiveStakingAmount(rewards)
        ? rewards
        : null;
};

export const toWholeVotes = (sun: StakingAmount): number =>
    new BigNumber(sun).dividedToIntegerBy(TRON_SUN_PER_VOTE).toNumber();

type GetTronMaxStakeAmountParams = {
    availableBalance: string;
    limits: StakingProductLimits;
    /** The freeze's own fee once the compose priced it, which the balance pays beside the reserve. */
    fee?: StakingAmount;
};

export const getTronMaxStakeAmount = ({
    availableBalance,
    limits,
    fee,
}: GetTronMaxStakeAmountParams): StakingAmount =>
    toStakingAmount(
        BigNumber.min(
            BigNumber.max(
                new BigNumber(availableBalance).minus(TRON_STAKE_RESERVE).minus(fee ?? 0),
                0,
            ),
            limits.maxStakeAmount,
        ),
    );

export type TronStepCheck =
    { kind: 'accepted'; amount: StakingAmount } | { kind: 'refused'; code: string };

const accepted = (amount: StakingAmount): TronStepCheck => ({ kind: 'accepted', amount });

const refused = (code: string): TronStepCheck => ({ kind: 'refused', code });

type CheckTronStepParams = {
    payload: TronStepPayload;
    account: StakingAccount;
    position: StakingPosition | null;
    limits: StakingProductLimits;
    votes?: number;
    composedAmount?: StakingAmount;
    composedFee?: StakingAmount;
};

/**
 * Whether the account and its position back the step, by the rules that offer the buttons; the plan
 * refuses with the code, the compose a plan the refreshed account no longer fits, the sign a composed
 * step, before the backend calls and once more at the device.
 */
export const checkTronStep = ({
    payload,
    account,
    position,
    limits,
    votes,
    composedAmount,
    composedFee,
}: CheckTronStepParams): TronStepCheck => {
    switch (payload.kind) {
        case 'freeze': {
            const maxStakeAmount = getTronMaxStakeAmount({
                availableBalance: account.availableBalance,
                limits,
                fee: composedFee,
            });

            return new BigNumber(payload.amount).gt(maxStakeAmount)
                ? refused(STAKING_PRODUCT_ERROR_CODES.amountAboveMaximum)
                : accepted(payload.amount);
        }
        case 'unstake': {
            const frozen = getTronUnstakableAmount(position, payload.resource);

            if (frozen === null || new BigNumber(payload.amount).gt(frozen)) {
                return refused(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
            }

            if (isTronUnstakeLimitReached(position)) {
                return refused(STAKING_PRODUCT_ERROR_CODES.unstakeLimitReached);
            }

            return accepted(payload.amount);
        }
        case 'vote': {
            const votingPower = getTronVotingPower(position);

            if (votingPower === null) {
                return refused(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);
            }

            if (votes !== undefined && votes > toWholeVotes(votingPower)) {
                return refused(STAKING_PRODUCT_ERROR_CODES.votesAboveVotingPower);
            }

            return accepted(ZERO_STAKING_AMOUNT);
        }
        case 'withdraw': {
            const withdrawable = getTronWithdrawableAmount(position);

            if (withdrawable === null) {
                return refused(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw);
            }

            if (composedAmount !== undefined && composedAmount !== withdrawable) {
                return refused(STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged);
            }

            return accepted(withdrawable);
        }
        case 'claim': {
            const rewards = getTronClaimableReward(position);

            return rewards === null
                ? refused(STAKING_PRODUCT_ERROR_CODES.nothingToClaim)
                : accepted(rewards);
        }
        default:
            return exhaustive(payload);
    }
};

export const getTronNativeProductTransactions = ({
    transactions,
}: GetTransactionsParams): StakingProductTransactions =>
    getStakingPositionTransactions({ transactions, getOperation: getTronStakingOperation });
