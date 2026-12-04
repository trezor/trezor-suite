import { selectStakingAccountAmountStakedElsewhere } from '@suite-common/earn-staking';
import { type StakingAmount } from '@suite-common/earn-staking-common';
import { isPositiveBalance } from '@suite-common/wallet-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { useStakingPositionDetail } from './useStakingPositionDetail';

export type StakedElsewhere = {
    amount: StakingAmount;
    hasStakeElsewhere: boolean;
    /** The account stakes outside of Suite and holds nothing in the product of the page. */
    isOnlyStakedElsewhere: boolean;
};

// The stake the account holds outside of Suite, as the page of a product Suite offers tells it.
// The page of the outside product itself shows that stake as its balance.
export const useStakedElsewhere = (): StakedElsewhere => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const amount = useSelector(state =>
        selectStakingAccountAmountStakedElsewhere(state, account.key),
    );

    const hasStakeElsewhere = descriptor.isCountedInAccountTotals && isPositiveBalance(amount);

    return {
        amount,
        hasStakeElsewhere,
        isOnlyStakedElsewhere: hasStakeElsewhere && position === null,
    };
};
