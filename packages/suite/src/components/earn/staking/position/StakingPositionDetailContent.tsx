import { type StakingProductDescriptor } from '@suite-common/earn-staking-common';
import { type Account } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { EmptyStakingCard } from './EmptyStakingCard/EmptyStakingCard';
import { StakingPositionDetailBalanceCard } from './StakingPositionDetailBalanceCard';
import { StakingPositionDetailClaimCard } from './StakingPositionDetailClaimCard';
import { StakingPositionDetailContextMessage } from './StakingPositionDetailContextMessage';
import { StakingPositionDetailHistory } from './StakingPositionDetailHistory';
import { StakingPositionDetailInfoCard } from './StakingPositionDetailInfoCard';
import { StakingPositionDetailLegalMessage } from './StakingPositionDetailLegalMessage';
import { StakingPositionDetailPendingCard } from './StakingPositionDetailPendingCard';
import { StakingPositionDetailStakedElsewhereBanner } from './StakingPositionDetailStakedElsewhereBanner';
import { StakingPositionDetailUnstakingCard } from './StakingPositionDetailUnstakingCard';
import { StakingPositionDetailWithdrawCard } from './StakingPositionDetailWithdrawCard';
import { CardanoPendingCard } from './cardano/CardanoPendingCard';
import { CardanoUnstakingCard } from './cardano/CardanoUnstakingCard';
import { DebugOnlyCardanoStakingCard } from './cardano/DebugOnlyCardanoStakingCard';
import { EthereumInstantStakeBanner } from './ethereum/EthereumInstantStakeBanner';
import { TronResourcesCard } from './tron/TronResourcesCard/TronResourcesCard';
import { TronUnassignedVotesBanner } from './tron/TronUnassignedVotesBanner';
import { TronUnstakingCard } from './tron/TronUnstakingCard/TronUnstakingCard';
import { useIsFirstTimeStaking } from './useIsFirstTimeStaking';
import {
    StakingPositionDetailProvider,
    useStakingPositionDetail,
} from './useStakingPositionDetail';
import { EarnPositionAccountBanners } from '../../common/position/EarnPositionAccountBanners';

const StakingPositionDetailOverview = () => {
    const { account } = useStakingPositionDetail();
    const isFirstTimeStaking = useIsFirstTimeStaking();

    if (isFirstTimeStaking) {
        return (
            <Column gap={16} alignItems="stretch">
                <EarnPositionAccountBanners account={account} />
                <StakingPositionDetailContextMessage />
                {/* An instant payout can end the whole staking; the shared key keeps its message. */}
                <EthereumInstantStakeBanner key="instant-stake-banner" />

                <EmptyStakingCard />
            </Column>
        );
    }

    return (
        <Column width="100%" maxWidth={480} gap={16} margin={{ horizontal: 'auto' }}>
            <EarnPositionAccountBanners account={account} />
            <StakingPositionDetailContextMessage />
            <EthereumInstantStakeBanner key="instant-stake-banner" />

            <StakingPositionDetailStakedElsewhereBanner showFor="only-staked-elsewhere" />
            <StakingPositionDetailBalanceCard />
            <DebugOnlyCardanoStakingCard />

            <TronUnassignedVotesBanner />

            <StakingPositionDetailWithdrawCard />

            <StakingPositionDetailUnstakingCard />
            <CardanoUnstakingCard />
            <TronUnstakingCard />

            <StakingPositionDetailPendingCard />
            <CardanoPendingCard />

            <StakingPositionDetailClaimCard />

            <StakingPositionDetailInfoCard />

            <StakingPositionDetailStakedElsewhereBanner showFor="also-staked-here" />

            <TronResourcesCard />

            <StakingPositionDetailLegalMessage />
        </Column>
    );
};

type StakingPositionDetailContentProps = {
    account: Account;
    descriptor: StakingProductDescriptor;
};

export const StakingPositionDetailContent = ({
    account,
    descriptor,
}: StakingPositionDetailContentProps) => (
    <StakingPositionDetailProvider account={account} descriptor={descriptor}>
        <Column gap={48} alignItems="stretch" data-testid="@earn/staking-position/content">
            <StakingPositionDetailOverview />

            <StakingPositionDetailHistory />
        </Column>
    </StakingPositionDetailProvider>
);
