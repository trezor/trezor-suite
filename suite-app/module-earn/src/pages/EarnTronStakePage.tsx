import { EarnStakingPage, TronStake, TronStakePageHeader } from '@trezor/suite';

export const EarnTronStakePage = () => (
    <EarnStakingPage header={TronStakePageHeader} content={TronStake} />
);
