import { HiddenNumericalValue } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';

type TronVoteLimitProps = {
    totalVotes: number;
};

export const TronVoteLimit = ({ totalVotes }: TronVoteLimitProps) => (
    <Translation
        id="TR_EARN_TRON_VOTES_EXCEED_TOTAL"
        values={{ total: <HiddenNumericalValue value={totalVotes} /> }}
    />
);
