import { EarnStakingPage, TronClaim, TronStakePageHeader } from '@trezor/suite';

export const EarnTronClaimPage = () => (
    <EarnStakingPage header={TronStakePageHeader} content={TronClaim} />
);
