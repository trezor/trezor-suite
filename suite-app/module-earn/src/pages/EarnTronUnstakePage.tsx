import { EarnStakingPage, TronStakePageHeader, TronUnstake } from '@trezor/suite';

export const EarnTronUnstakePage = () => (
    <EarnStakingPage header={TronStakePageHeader} content={TronUnstake} />
);
