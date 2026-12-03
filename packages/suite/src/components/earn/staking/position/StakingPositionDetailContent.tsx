import { type StakingProductDescriptor } from '@suite-common/earn-staking-common';
import { type Account } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { StakingPositionDetailBalanceCard } from './StakingPositionDetailBalanceCard';
import { StakingPositionDetailClaimCard } from './StakingPositionDetailClaimCard';
import { StakingPositionDetailContextMessage } from './StakingPositionDetailContextMessage';
import { StakingPositionDetailInfoCard } from './StakingPositionDetailInfoCard';
import { StakingPositionDetailLegalMessage } from './StakingPositionDetailLegalMessage';
import { StakingPositionDetailPendingCard } from './StakingPositionDetailPendingCard';
import { StakingPositionDetailStakedElsewhereBanner } from './StakingPositionDetailStakedElsewhereBanner';
import { StakingPositionDetailStakedElsewhereCard } from './StakingPositionDetailStakedElsewhereCard';
import { StakingPositionDetailTransactions } from './StakingPositionDetailTransactions';
import { StakingPositionDetailUnstakingCard } from './StakingPositionDetailUnstakingCard';
import { StakingPositionDetailWithdrawCard } from './StakingPositionDetailWithdrawCard';
import { CardanoPendingCard } from './cardano/CardanoPendingCard';
import { CardanoUnstakingCard } from './cardano/CardanoUnstakingCard';
import { EthereumInstantStakeBanner } from './ethereum/EthereumInstantStakeBanner';
import { SolanaRewardsHistory } from './solana/SolanaRewardsHistory';
import { SolanaRewardsWarning } from './solana/SolanaRewardsWarning';
import { TronResourcesCard } from './tron/TronResourcesCard/TronResourcesCard';
import { TronUnassignedVotesBanner } from './tron/TronUnassignedVotesBanner';
import { TronUnstakingCard } from './tron/TronUnstakingCard/TronUnstakingCard';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { EarnPositionAccountBanners } from '../../common/position/EarnPositionAccountBanners';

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
            <Column width="100%" maxWidth={480} gap={16} margin={{ horizontal: 'auto' }}>
                <EarnPositionAccountBanners account={account} />
                <StakingPositionDetailContextMessage />
                <EthereumInstantStakeBanner />
                <SolanaRewardsWarning />

                <StakingPositionDetailStakedElsewhereBanner showFor="only-staked-elsewhere" />
                <StakingPositionDetailBalanceCard />
                <StakingPositionDetailStakedElsewhereCard />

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

            {descriptor.networkType === 'solana' ? (
                <SolanaRewardsHistory />
            ) : (
                <StakingPositionDetailTransactions />
            )}
        </Column>
    </StakingPositionDetailProvider>
);
