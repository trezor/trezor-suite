import { EarnStakingPage, TronStakePageHeader, TronVote } from '@trezor/suite';

export const EarnTronVotePage = () => (
    <EarnStakingPage header={TronStakePageHeader} content={TronVote} />
);
