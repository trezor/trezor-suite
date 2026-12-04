import { useSolStakingRewardsWarning } from '@suite-common/earn-staking-api';

import { SOLANA_REWARDS_PAGE_SIZE } from './SolanaRewardsHistory';
import { StakingRewardsWarning } from './StakingRewardsWarning';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

// The staking API reports when it has no rewards of the account yet, as after a first stake,
// so the rewards that should be listed are not missing for good. Only a counted position has
// rewards the API follows, as the legacy dashboard read it from an active staking account.
export const SolanaRewardsWarning = () => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const isWarningAsked =
        descriptor.networkType === 'solana' &&
        descriptor.isCountedInAccountTotals &&
        position !== null;

    const { shouldShowWarning } = useSolStakingRewardsWarning(account, {
        limit: SOLANA_REWARDS_PAGE_SIZE,
    });

    if (!isWarningAsked || !shouldShowWarning) {
        return null;
    }

    return <StakingRewardsWarning />;
};
