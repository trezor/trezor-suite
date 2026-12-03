import { useStakingActivationDays } from '@suite-common/earn';
import { useStakingDaysUntil, useStakingPeriods } from '@suite-common/earn-staking';

import { useSelector } from '#src/hooks/suite/useSelector';

import { InstantStakeBanner } from './InstantStakeBanner';
import { selectAccountInstantStakeTransactions } from './instantStakeSelectors';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

// The Everstake pool fills a stake or an unstake at once from the opposite queue when it can, and
// the page says so once the transaction shows what it filled. The rest waits out the queue: a dated
// activation or unlock counts down, and without one the product's period stands in, as legacy did.
export const EthereumInstantStakeBanner = () => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const transactions = useSelector(state =>
        selectAccountInstantStakeTransactions(state, account.key),
    );

    const { entryPeriodDays, exitPeriodDays } = useStakingPeriods(descriptor.id);
    const daysUntilActivation = useStakingActivationDays(account.key, descriptor.id);
    const daysUntilUnlock = useStakingDaysUntil(position?.unlocks[0]?.availableAt ?? null);

    if (descriptor.networkType !== 'ethereum') {
        return null;
    }

    return (
        <InstantStakeBanner
            account={account}
            txs={transactions}
            daysToAddToPool={daysUntilActivation ?? entryPeriodDays}
            daysToUnstake={daysUntilUnlock ?? exitPeriodDays}
        />
    );
};
