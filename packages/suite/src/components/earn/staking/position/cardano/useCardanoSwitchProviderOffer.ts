import { formatStakingAmount, useStakingRate } from '@suite-common/earn-staking';
import {
    type StakingRateKind,
    getStakingEarningAmount,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

import { useStakingPositionDetail } from '../useStakingPositionDetail';
import {
    type CardanoProviderUpdate,
    type CardanoProviderUpdateKind,
} from './useCardanoProviderUpdate';

export type CardanoSwitchProviderOffer = {
    /** The page offers to update the provider, and the offered product has a rate to tell. */
    isShown: boolean;
    kind: CardanoProviderUpdateKind | null;
    rate: number | null;
    rateKind: StakingRateKind | null;
    /** What a year at the offered rate would earn on the delegated stake, in the network's units. */
    yearlyRewards: string;
};

// A delegation moves as a whole, so the offer rates the whole stake at the offered product's rate.
// The balance card resolves the update once and hands it in, as it does to the offer row.
export const useCardanoSwitchProviderOffer = ({
    kind,
    offeredDescriptor,
}: CardanoProviderUpdate): CardanoSwitchProviderOffer => {
    const { account, position } = useStakingPositionDetail();

    const { rate, rateKind } = useStakingRate({ productId: offeredDescriptor?.id ?? null });

    const stake = position === null ? '0' : getStakingEarningAmount(position.balances);

    const yearlyRewards = formatStakingAmount({
        amount: stakingAmountSchema.parse(
            new BigNumber(stake)
                .times(rate ?? 0)
                .div(100)
                .integerValue(BigNumber.ROUND_DOWN)
                .toFixed(0),
        ),
        networkSymbol: account.symbol,
    });

    const isShown = kind !== null && rate !== null && isPositiveBalance(yearlyRewards);

    return { isShown, kind, rate, rateKind, yearlyRewards };
};
