import { useStakingActivationDays } from '@suite-common/earn';
import { useStakingDaysUntil, useStakingPeriods } from '@suite-common/earn-staking';
import { isPositiveBalance } from '@suite-common/wallet-utils';

import { InstantStakeBanner } from './InstantStakeBanner';
import { useAnnouncedInstantFill } from './useAnnouncedInstantFill';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

// The Everstake pool fills a stake or an unstake at once from the opposite queue when it can, and
// the page says so once the position shows what it filled. The rest waits out the queue: a dated
// activation or unlock counts down, and without one the product's period stands in, as legacy did.
export const EthereumInstantStakeBanner = () => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const { fill, dismiss } = useAnnouncedInstantFill(position);

    const { entryPeriodDays, exitPeriodDays } = useStakingPeriods(descriptor.id);
    const daysUntilActivation = useStakingActivationDays(account.key, descriptor.id);
    const daysUntilUnlock = useStakingDaysUntil(position?.unlocks[0]?.availableAt ?? null);

    if (descriptor.networkType !== 'ethereum' || fill === null) {
        return null;
    }

    return (
        <InstantStakeBanner
            fill={fill}
            networkSymbol={account.symbol}
            daysToAddToPool={
                position && isPositiveBalance(position.balances.pending)
                    ? (daysUntilActivation ?? entryPeriodDays)
                    : null
            }
            daysToUnstake={
                position && isPositiveBalance(position.balances.unstaking)
                    ? (daysUntilUnlock ?? exitPeriodDays)
                    : null
            }
            onClose={dismiss}
        />
    );
};
