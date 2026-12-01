import { Icon, Paragraph, Row } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';

import { DiscreetTranslation } from '#src/components/suite/DiscreetTranslation';

type EarnStakingRemainingVotesProps = {
    count: string;
};

export const EarnStakingRemainingVotes = ({ count }: EarnStakingRemainingVotesProps) => (
    <Row gap={4}>
        <Icon as={InfoIcon} size={20} intent="info" />
        <Paragraph
            typographyStyle="body-sm"
            intent="info"
            data-testid="@earn/dashboard/staking/votes-left-notice"
        >
            <DiscreetTranslation
                id="TR_EARN_TRON_VOTES_LEFT_NOTICE"
                discreetId="TR_EARN_TRON_VOTES_LEFT_NOTICE_DISCREET"
                values={{ count }}
            />
        </Paragraph>
    </Row>
);
