import {
    formatStakingAmount,
    getPotentialStakingRewards,
    getStakeableBalance,
    getStakingMinimumBalance,
    hasEnoughBalanceForStaking,
    useStakingAccess,
    useStakingRate,
} from '@suite-common/earn-staking';
import { type StakingAmount, getStakingEarningAmount } from '@suite-common/earn-staking-common';
import { isPositiveBalance } from '@suite-common/wallet-utils';

import { getStakingPositionOperationState } from './getStakingPositionOperationState';
import { useStakedElsewhere } from './useStakedElsewhere';
import { useStakingPositionDetail } from './useStakingPositionDetail';

export type StakingPositionEarnMore = {
    /** A stake can start in the product, so the account is offered to earn on its balance. */
    isShown: boolean;
    /** The account stakes already, here or elsewhere, so the offer is to earn more. */
    isEarningMore: boolean;
    /** The balance reaches the product's minimum for staking with its fees. */
    hasEnoughBalance: boolean;
    /** The least balance a stake can start from, in the network's units. */
    minimumBalance: string;
    /** The least the product takes at a stake, in the network's units. */
    minimumStake: string;
    /** What stays on the account for the network fees of later operations, in the network's units. */
    feeReserve: string;
    /** What the account could stake today, in the network's units. */
    stakeableBalance: string;
    /** What a year at the product rate would add on it, in the network's units. */
    yearlyRewards: string;
};

export const useStakingPositionEarnMore = (): StakingPositionEarnMore => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { hasStakeElsewhere } = useStakedElsewhere();

    const access = useStakingAccess(descriptor.id);
    const { rate } = useStakingRate({ productId: descriptor.id });

    const { availableBalance, symbol } = account;
    const { limits } = descriptor;

    const stakingMinimumBalance = getStakingMinimumBalance({ limits });

    const formatAmount = (amount: StakingAmount) =>
        formatStakingAmount({ amount, networkSymbol: symbol });

    const minimumBalance = formatAmount(stakingMinimumBalance.minimumBalance);
    const minimumStake = formatAmount(stakingMinimumBalance.minimumStake);
    const feeReserve = formatAmount(stakingMinimumBalance.feeReserve);

    const stakeableBalance = formatAmount(getStakeableBalance({ availableBalance, limits }));

    const yearlyRewards = formatAmount(
        getPotentialStakingRewards({ accounts: [{ availableBalance }], limits, rate }),
    );

    const isStakeOffered = !getStakingPositionOperationState({
        position,
        access,
        operation: 'stake',
    }).isDisabled;

    const isBalanceStaked = position?.lockup === 'liquid';
    const hasEnoughBalance = hasEnoughBalanceForStaking({ availableBalance, limits });

    const hasStaked =
        position !== null && isPositiveBalance(getStakingEarningAmount(position.balances));

    // Enough balance earns nothing without a rate, and then there is nothing to offer.
    const isOfferMade = hasEnoughBalance ? isPositiveBalance(yearlyRewards) : true;

    const isShown = isStakeOffered && !isBalanceStaked && isOfferMade;
    const isEarningMore = hasStaked || hasStakeElsewhere;

    return {
        isShown,
        isEarningMore,
        hasEnoughBalance,
        minimumBalance,
        minimumStake,
        feeReserve,
        stakeableBalance,
        yearlyRewards,
    };
};
