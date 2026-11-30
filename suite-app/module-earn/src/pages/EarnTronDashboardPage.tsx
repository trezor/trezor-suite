import { EarnStakingPage, TronStakePageHeader, TronStakingDashboard } from '@trezor/suite';

export const EarnTronDashboardPage = () => (
    <EarnStakingPage
        header={TronStakePageHeader}
        content={TronStakingDashboard}
        stakingNoticeNetwork="trx"
    />
);
