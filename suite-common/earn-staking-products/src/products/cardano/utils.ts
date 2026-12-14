import {
    type CardanoDrep,
    type CardanoVoteDelegation,
    type GetTransactionsParams,
    type StakingAccount,
    type StakingAmount,
    type StakingOperation,
    type StakingPositionActivation,
    type StakingPositionBalances,
    type StakingPositionTarget,
    type StakingPositionTransaction,
    type StakingProductTarget,
    type StakingProductTransactions,
    type StakingProvider,
    type StakingTransaction,
    cardanoPoolIdSchema,
    isPendingStakingTransaction,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
    type CardanoVoteDrep,
    decodeCardanoDrepId,
    getCardanoDrepId,
} from '@trezor/network-cardano-suite-common';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber, getOwnValue } from '@trezor/utils';

import {
    CARDANO_ACTIVATION_PERIOD_MAX_DAYS,
    CARDANO_DREP_PROVIDER_IDS,
    CARDANO_STAKING_OPERATIONS_BY_SUBTYPE,
} from './constants';
import { getStakingPositionTransactions } from '../../utils/getStakingPositionTransactions';
import {
    ZERO_STAKING_AMOUNT,
    isPositiveStakingAmount,
    toStakingAmount,
} from '../../utils/stakingAmounts';

const DAY_MS = 24 * 60 * 60 * 1000;

export const isCardanoStakeKeyRegistered = ({ misc }: StakingAccount) =>
    misc?.staking?.isActive === true;

export const getParsedCardanoAvailableBalance = ({
    availableBalance,
}: StakingAccount): StakingAmount | null => {
    const parsedBalance = stakingAmountSchema.safeParse(availableBalance);

    return parsedBalance.success ? parsedBalance.data : null;
};

type ParsedCardanoStakingInfo = {
    availableBalance: StakingAmount;
    /** The stake address a withdrawal names; empty on a key the backend reports none for. */
    stakeAddress: string | null;
    poolId: string | null;
    rewards: StakingAmount;
    drep: CardanoDrep | null;
};

type GetParsedCardanoStakingInfoParams = {
    account: StakingAccount;
};

export const getParsedCardanoStakingInfo = ({
    account,
}: GetParsedCardanoStakingInfoParams): ParsedCardanoStakingInfo | null => {
    const staking = account.misc?.staking;

    if (!staking?.isActive) {
        return null;
    }

    const availableBalance = getParsedCardanoAvailableBalance(account);
    const rewards = stakingAmountSchema.safeParse(staking.rewards);

    const poolId = staking.poolId
        ? cardanoPoolIdSchema.safeParse(staking.poolId.toLowerCase())
        : null;

    if (availableBalance === null || !rewards.success || poolId?.success === false) {
        return null;
    }

    return {
        availableBalance,
        stakeAddress: staking.address === '' ? null : staking.address,
        poolId: poolId?.data ?? null,
        rewards: rewards.data,
        drep: staking.drep?.drep_id
            ? { id: staking.drep.drep_id, hasScript: staking.drep.has_script }
            : null,
    };
};

// The reward balance is delegated with the stake but is not in the available balance, which a
// pending send already reduces: the stake holds both, as the pool balance does on Ethereum.
export const getCardanoStakedAmount = ({
    availableBalance,
    rewards,
}: Pick<ParsedCardanoStakingInfo, 'availableBalance' | 'rewards'>): StakingAmount =>
    toStakingAmount(new BigNumber(availableBalance).plus(rewards));

// What a delegation of the account covers: the available balance, with the rewards
// a registered key holds, since they stay delegated through a change of pool.
export const getCardanoStakeAmount = (account: StakingAccount): StakingAmount | null => {
    const stakingInfo = getParsedCardanoStakingInfo({ account });

    return stakingInfo === null
        ? getParsedCardanoAvailableBalance(account)
        : getCardanoStakedAmount(stakingInfo);
};

export const isCardanoWithdrawalBlocked = ({
    rewards,
    drep,
}: Pick<ParsedCardanoStakingInfo, 'rewards' | 'drep'>): boolean =>
    isPositiveStakingAmount(rewards) && drep === null;

export const getCardanoVoteDrep = (drepId: string): CardanoVoteDrep | null => {
    switch (drepId) {
        case CARDANO_ALWAYS_ABSTAIN_DREP_ID:
            return { type: PROTO.CardanoDRepType.ABSTAIN };
        case CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID:
            return { type: PROTO.CardanoDRepType.NO_CONFIDENCE };
        default:
            return decodeCardanoDrepId(drepId);
    }
};

export type SelectCardanoDelegationPoolParams = {
    currentPoolId: string | null;
    poolIds: readonly string[];
    defaultPoolId: string;
    targets: readonly StakingProductTarget[];
};

export const selectCardanoDelegationPool = ({
    currentPoolId,
    poolIds,
    defaultPoolId,
    targets,
}: SelectCardanoDelegationPoolParams): string => {
    if (currentPoolId !== null && poolIds.includes(currentPoolId)) {
        return currentPoolId;
    }

    const [leastSaturatedTarget] = targets
        .filter(
            (target): target is StakingProductTarget & { saturation: number } =>
                target.saturation !== null && poolIds.includes(target.address),
        )
        .toSorted((a, b) => a.saturation - b.saturation);

    return leastSaturatedTarget?.address ?? defaultPoolId;
};

// The backend may spell a DRep in the legacy CIP-105 form, so the delegation reads the canonical id.
export const getCardanoVoteDelegation = (
    drep: CardanoDrep | null,
): CardanoVoteDelegation | null => {
    if (drep === null) {
        return null;
    }

    const drepId = getCardanoDrepId({ drepId: drep.id, hasScript: drep.hasScript });
    const providerId = getOwnValue(CARDANO_DREP_PROVIDER_IDS, drepId);

    switch (drepId) {
        case CARDANO_ALWAYS_ABSTAIN_DREP_ID:
            return { kind: 'abstain', drepId };
        case CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID:
            return { kind: 'no-confidence', drepId };
        default:
            return providerId === undefined
                ? { kind: 'custom', drepId }
                : { kind: 'provider', providerId, drepId };
    }
};

// The backend subtypes the certificates of a transaction; a plain transfer has none. It subtypes a
// received transaction too, whose inputs are none of this account's, so its certificates are its
// sender's: a payment that also delegates the sender's stake key is no staking of this account.
export const getCardanoStakingOperation = ({
    type,
    cardanoSpecific,
}: StakingTransaction): StakingOperation | undefined => {
    const subtype = cardanoSpecific?.subtype;

    if (type === 'recv' || subtype === undefined) {
        return undefined;
    }

    return getOwnValue(CARDANO_STAKING_OPERATIONS_BY_SUBTYPE, subtype);
};

const isLaterStakingTransaction = (a: StakingTransaction, b: StakingTransaction): boolean => {
    const blockHeightA = a.blockHeight ?? 0;
    const blockHeightB = b.blockHeight ?? 0;

    if (blockHeightA !== blockHeightB) {
        return blockHeightA > blockHeightB;
    }

    return (a.blockTime ?? 0) > (b.blockTime ?? 0);
};

type GetCardanoDelegatedAtParams = {
    transactions: readonly StakingTransaction[];
};

// When the delegation a stake key waits on for its first reward confirmed: the latest confirmed
// staking transaction, if it delegates. A later claim or deregistration dates nothing, since a
// claim empties the reward balance of a delegation long active; a vote changes no delegation and is
// passed over.
export const getCardanoDelegatedAt = ({
    transactions,
}: GetCardanoDelegatedAtParams): number | null => {
    let latest: StakingTransaction | null = null;

    for (const transaction of transactions) {
        const operation = getCardanoStakingOperation(transaction);

        if (
            operation === undefined ||
            operation === 'vote' ||
            isPendingStakingTransaction(transaction)
        ) {
            continue;
        }

        if (latest === null || isLaterStakingTransaction(transaction, latest)) {
            latest = transaction;
        }
    }

    if (latest === null || getCardanoStakingOperation(latest) !== 'stake' || !latest.blockTime) {
        return null;
    }

    return latest.blockTime * 1000;
};

type GetPositionActivationsParams = {
    staked: StakingAmount;
    rewards: StakingAmount;
    poolId: string | null;
    delegatedAt: number | null;
};

// The chain dates no activation, so a delegation counts as activating from the time it confirmed
// until its first reward, for the longest activation at most. The whole stake waits, as the
// delegation covers the whole balance. The activation stays past `availableAt`, like a Tron unlock:
// a reader settles it by the time.
export const getPositionActivations = ({
    staked,
    rewards,
    poolId,
    delegatedAt,
}: GetPositionActivationsParams): StakingPositionActivation[] => {
    if (poolId === null || delegatedAt === null || isPositiveStakingAmount(rewards)) {
        return [];
    }

    const activation: StakingPositionActivation = {
        amount: staked,
        startedAt: delegatedAt,
        availableAt: delegatedAt + CARDANO_ACTIVATION_PERIOD_MAX_DAYS * DAY_MS,
    };

    return [activation];
};

type IsPositionOperationAvailableParams = {
    operation: StakingOperation;
    rewards: StakingAmount;
    isWithdrawalBlocked: boolean;
    hasPendingTransaction: boolean;
};

const isPositionOperationAvailable = ({
    operation,
    rewards,
    isWithdrawalBlocked,
    hasPendingTransaction,
}: IsPositionOperationAvailableParams): boolean => {
    switch (operation) {
        case 'stake':
            // The delegation already covers the whole balance.
            return false;
        case 'unstake':
            // Deregistration withdraws the rewards in the same transaction.
            return !isWithdrawalBlocked && !hasPendingTransaction;
        case 'claim':
            return (
                isPositiveStakingAmount(rewards) && !isWithdrawalBlocked && !hasPendingTransaction
            );
        case 'vote':
            return true;
        case 'withdraw':
        case 'redelegate':
            return false;
        default:
            return exhaustive(operation);
    }
};

type GetPositionOperationsParams = {
    operations: readonly StakingOperation[];
    rewards: StakingAmount;
    isWithdrawalBlocked: boolean;
    pendingTransactions: readonly StakingPositionTransaction[];
};

export const getPositionOperations = ({
    operations,
    rewards,
    isWithdrawalBlocked,
    pendingTransactions,
}: GetPositionOperationsParams): StakingOperation[] =>
    operations.filter(operation =>
        isPositionOperationAvailable({
            operation,
            rewards,
            isWithdrawalBlocked,
            hasPendingTransaction: pendingTransactions.length > 0,
        }),
    );

type GetPositionTargetsParams = {
    poolId: string | null;
    staked: StakingAmount;
    provider: StakingProvider;
};

// The target tells a delegated key from a registered one, so it stays while the balance is empty.
export const getPositionTargets = ({
    poolId,
    staked,
    provider,
}: GetPositionTargetsParams): StakingPositionTarget[] => {
    if (poolId === null) {
        return [];
    }

    const target: StakingPositionTarget = {
        address: poolId,
        providerId: provider.id,
        ...(provider.status === 'external' || provider.name === undefined
            ? {}
            : { name: provider.name }),
        amount: staked,
    };

    return [target];
};

type GetPositionBalancesParams = {
    staked: StakingAmount;
    rewards: StakingAmount;
};

export const getPositionBalances = ({
    staked,
    rewards,
}: GetPositionBalancesParams): StakingPositionBalances => ({
    staked,
    pending: ZERO_STAKING_AMOUNT,
    unstaking: ZERO_STAKING_AMOUNT,
    withdrawable: ZERO_STAKING_AMOUNT,
    rewards,
});

export const getCardanoProductTransactions = ({
    transactions,
}: GetTransactionsParams): StakingProductTransactions =>
    getStakingPositionTransactions({ transactions, getOperation: getCardanoStakingOperation });
