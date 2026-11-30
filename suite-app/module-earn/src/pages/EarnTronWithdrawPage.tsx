import { EarnStakingPage, TronStakePageHeader, TronWithdraw } from '@trezor/suite';

export const EarnTronWithdrawPage = () => (
    <EarnStakingPage header={TronStakePageHeader} content={TronWithdraw} />
);
