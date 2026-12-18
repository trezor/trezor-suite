import { Translation } from '@suite/intl';
import { Banner } from '@trezor/components';

// The rewards history can lag behind the chain by an epoch, which is nothing to worry about.
export const StakingRewardsWarning = () => (
    <Banner
        intent="info"
        icon
        data-testid="@wallet/staking/rewards-warning"
        description={<Translation id="TR_EARN_STAKING_DETAIL_SOL_REWARD_DELAY" />}
    />
);
