import {
    formatStakingAmount,
    getPotentialStakingRewards,
    getStakeableBalance,
    hasEnoughBalanceForStaking,
    useStakingAccess,
    useStakingRate,
} from '@suite-common/earn-staking';
import { getStakingEarningAmount } from '@suite-common/earn-staking-common';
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
    /** The least the product takes at a stake, in the network's units. */
    minStakeAmount: string;
    /** What the account could stake today, in the network's units. */
    stakeableBalance: string;
    /** What a year at the product rate would add on it, in the network's units. */
    yearlyRewards: string;
};

// The offer to stake what the account still holds. It is made only when a stake can start: the
// product takes new stake (an outdated firmware only asks for the update first) and the position
// does not stake the balance itself already, as a Cardano delegation does; a liquid staking token
// is held next to the balance, which stays free to stake. A balance that reaches the product's
// minimum for staking with its fees is offered what it would earn; a lower one is told the
// minimum, so the account knows what it is short of.
export const useStakingPositionEarnMore = (): StakingPositionEarnMore => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { hasStakeElsewhere } = useStakedElsewhere();

    const access = useStakingAccess(descriptor.id);
    const { rate } = useStakingRate({ productId: descriptor.id });

    const { availableBalance, symbol } = account;
    const { limits } = descriptor;

    const minStakeAmount = formatStakingAmount({
        amount: limits.minStakeAmount,
        networkSymbol: symbol,
    });

    const stakeableBalance = formatStakingAmount({
        amount: getStakeableBalance({ availableBalance, limits }),
        networkSymbol: symbol,
    });

    const yearlyRewards = formatStakingAmount({
        amount: getPotentialStakingRewards({ accounts: [{ availableBalance }], limits, rate }),
        networkSymbol: symbol,
    });

    const isStakeOffered = !getStakingPositionOperationState({
        position,
        access,
        operation: 'stake',
    }).isDisabled;

    const isBalanceStaked =
        position?.lockup === 'liquid' && position.details?.kind !== 'liquid-token';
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
        minStakeAmount,
        stakeableBalance,
        yearlyRewards,
    };
};
