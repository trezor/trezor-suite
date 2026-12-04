import {
    formatStakingAmount,
    getPotentialStakingRewards,
    getStakeableBalance,
    useStakingAccess,
    useStakingRate,
} from '@suite-common/earn-staking';
import { getStakingEarningAmount } from '@suite-common/earn-staking-common';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

import { getStakingPositionOperationState } from './getStakingPositionOperationState';
import { useStakedElsewhere } from './useStakedElsewhere';
import { useStakingPositionDetail } from './useStakingPositionDetail';

export type StakingPositionEarnMore = {
    /** The account can put a meaningful amount at stake in the product, and that would earn. */
    isShown: boolean;
    /** The account stakes already, here or elsewhere, so the offer is to earn more. */
    isEarningMore: boolean;
    /** What the account could stake today, in the network's units. */
    stakeableBalance: string;
    /** What a year at the product rate would add on it, in the network's units. */
    yearlyRewards: string;
};

// The offer to stake what the account still holds. It is made only when a stake can start: the
// product takes new stake (an outdated firmware only asks for the update first), the position
// does not stake the balance itself already, as a Cardano delegation does, and the balance
// reaches the product's minimum for staking with its fees, so the offer is never for dust.
export const useStakingPositionEarnMore = (): StakingPositionEarnMore => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { hasStakeElsewhere } = useStakedElsewhere();

    const access = useStakingAccess(descriptor.id);
    const { rate } = useStakingRate({ productId: descriptor.id });

    const { availableBalance, symbol } = account;
    const { limits } = descriptor;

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
    const isBalanceStaked = position?.lockup === 'liquid';
    const hasEnoughBalance = new BigNumber(availableBalance).gte(limits.minBalanceForStaking);

    const hasStaked =
        position !== null && isPositiveBalance(getStakingEarningAmount(position.balances));

    return {
        isShown:
            isStakeOffered &&
            !isBalanceStaked &&
            hasEnoughBalance &&
            isPositiveBalance(yearlyRewards),
        isEarningMore: hasStaked || hasStakeElsewhere,
        stakeableBalance,
        yearlyRewards,
    };
};
