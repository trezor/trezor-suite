import {
    type GetPositionParams,
    type StakingAccount,
    type StakingPosition,
    type StakingPositionDetails,
    type StakingPositionTransaction,
    type StakingPositionWarning,
    type StakingProductDescriptor,
    type StakingProvider,
} from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

import {
    getCardanoDelegatedAt,
    getCardanoStakingOperation,
    getCardanoVote,
    getParsedCardanoAvailableBalance,
    getParsedCardanoStakingInfo,
    getPositionActivations,
    getPositionBalances,
    getPositionOperations,
    getPositionTargets,
    isCardanoStakeKeyRegistered,
} from './utils';
import { getStakingPositionStatus } from '../../utils/getStakingPositionStatus';
import { getStakingPositionTransactions } from '../../utils/getStakingPositionTransactions';
import {
    ZERO_STAKING_AMOUNT,
    isPositiveStakingAmount,
    toStakingAmount,
} from '../../utils/stakingAmounts';

type GetPendingFirstStakePositionParams = {
    descriptor: StakingProductDescriptor;
    account: StakingAccount;
    stakingTransactions: readonly StakingPositionTransaction[];
    pendingTransactions: readonly StakingPositionTransaction[];
};

// Suite stakes with Everstake only, so a stake key whose registration is still pending belongs to
// the Everstake product, with the balance waiting to be delegated.
const getPendingFirstStakePosition = ({
    descriptor,
    account,
    stakingTransactions,
    pendingTransactions,
}: GetPendingFirstStakePositionParams): StakingPosition | null => {
    const availableBalance = getParsedCardanoAvailableBalance(account);

    if (
        availableBalance === null ||
        !pendingTransactions.some(({ operation }) => operation === 'stake')
    ) {
        return null;
    }

    return {
        productId: descriptor.id,
        status: 'activating',
        lockup: 'liquid',
        balances: {
            staked: ZERO_STAKING_AMOUNT,
            pending: availableBalance,
            unstaking: ZERO_STAKING_AMOUNT,
            withdrawable: ZERO_STAKING_AMOUNT,
            rewards: ZERO_STAKING_AMOUNT,
        },
        activations: [{ amount: availableBalance, startedAt: null, availableAt: null }],
        unlocks: [],
        targets: [],
        operations: [],
        transactions: stakingTransactions,
        pendingTransactions,
        warnings: [],
        details: { kind: 'cardano-delegation', poolId: null, drep: null, vote: null },
        revalidateAt: null,
    };
};

export type GetCardanoProductPositionParams = GetPositionParams & {
    descriptor: StakingProductDescriptor;
    provider: StakingProvider;
    ownsPool: (poolId: string | null) => boolean;
    ownsPendingFirstStake: boolean;
};

export const getCardanoProductPosition = ({
    descriptor,
    provider,
    account,
    transactions,
    ownsPool,
    ownsPendingFirstStake,
}: GetCardanoProductPositionParams): StakingPosition | null => {
    const { transactions: stakingTransactions, pendingTransactions } =
        getStakingPositionTransactions({ transactions, getOperation: getCardanoStakingOperation });

    if (!isCardanoStakeKeyRegistered(account)) {
        if (!ownsPendingFirstStake) {
            return null;
        }

        return getPendingFirstStakePosition({
            descriptor,
            account,
            stakingTransactions,
            pendingTransactions,
        });
    }

    const stakingInfo = getParsedCardanoStakingInfo({ account });

    if (stakingInfo === null || !ownsPool(stakingInfo.poolId)) {
        return null;
    }

    const { availableBalance, poolId, rewards, drep } = stakingInfo;
    // The reward balance is delegated with the stake but is not in the available balance, which a
    // pending send already reduces: staked holds both, as the pool balance does on Ethereum.
    const staked = toStakingAmount(new BigNumber(availableBalance).plus(rewards));
    const isWithdrawalBlocked = isPositiveStakingAmount(rewards) && drep === null;

    const balances = getPositionBalances({ staked, rewards });
    // The status follows the balances alone: a delegation waiting for its first reward is active
    // on chain and liquid, so its activation annotates the stake without moving it to pending.
    const status = getStakingPositionStatus({ balances });

    const activations = getPositionActivations({
        staked,
        rewards,
        poolId,
        delegatedAt: getCardanoDelegatedAt({ transactions }),
    });

    const operations = getPositionOperations({
        operations: descriptor.operations,
        rewards,
        isWithdrawalBlocked,
        pendingTransactions,
    });

    const targets = getPositionTargets({ poolId, staked, provider });

    const warnings: StakingPositionWarning[] = [
        ...(provider.status === 'retired'
            ? [{ code: 'outdated-provider' as const, providerId: provider.id }]
            : []),
        ...(isWithdrawalBlocked ? [{ code: 'missing-drep' as const }] : []),
        ...(poolId === null ? [{ code: 'no-stake-pool' as const }] : []),
    ];

    const details: StakingPositionDetails = {
        kind: 'cardano-delegation',
        poolId,
        drep,
        vote: getCardanoVote(drep),
    };

    return {
        productId: descriptor.id,
        status,
        lockup: 'liquid',
        balances,
        activations,
        unlocks: [],
        targets,
        operations,
        transactions: stakingTransactions,
        pendingTransactions,
        warnings,
        details,
        revalidateAt: null,
    };
};
