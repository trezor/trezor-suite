import { DiscreetTranslation } from '#src/components/suite/DiscreetTranslation';

type TronUnassignedVotesProps = {
    count: string | number;
};

export const TronUnassignedVotes = ({ count }: TronUnassignedVotesProps) => (
    <DiscreetTranslation
        id="TR_EARN_TRON_VOTES_LEFT_BADGE"
        discreetId="TR_EARN_TRON_VOTES_LEFT_BADGE_DISCREET"
        values={{ count }}
    />
);
