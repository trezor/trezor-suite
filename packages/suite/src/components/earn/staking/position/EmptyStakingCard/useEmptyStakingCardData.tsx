import { type ReactNode } from 'react';

import { AssetSymbol } from '@suite/assets';
import {
    formatStakingAmount,
    getPotentialStakingRewards,
    hasEnoughBalanceForStaking,
    useStakingRate,
} from '@suite-common/earn-staking';
import { useFormatters } from '@suite-common/formatters';
import { isPositiveBalance } from '@suite-common/wallet-utils';

import { useStakingPositionDetail } from '../useStakingPositionDetail';

export interface EmptyStakingCardData {
    rate: number | null;
    potentialRewards: string;
    hasPotentialRewards: boolean;
    hasEnoughBalance: boolean;
    displaySymbol: ReactNode;
}

export const useEmptyStakingCardData = (): EmptyStakingCardData => {
    const { CryptoAmountFormatter } = useFormatters();

    const { account, descriptor } = useStakingPositionDetail();
    const { availableBalance, symbol } = account;
    const { limits } = descriptor;

    const { rate } = useStakingRate({ productId: descriptor.id, accountKey: account.key });

    const potentialRewardsAmount = getPotentialStakingRewards({
        accounts: [{ availableBalance }],
        limits,
        rate,
    });

    const potentialRewards = CryptoAmountFormatter.format(
        formatStakingAmount({ amount: potentialRewardsAmount, networkSymbol: symbol }),
        {
            symbol,
            isBalance: true,
            withSymbol: false,
            isEllipsisAppended: false,
            maxDisplayedDecimals: 8,
        },
    );

    return {
        rate,
        potentialRewards,
        hasPotentialRewards: isPositiveBalance(potentialRewardsAmount),
        hasEnoughBalance: hasEnoughBalanceForStaking({ availableBalance, limits }),
        displaySymbol: <AssetSymbol networkSymbol={symbol} />,
    };
};
