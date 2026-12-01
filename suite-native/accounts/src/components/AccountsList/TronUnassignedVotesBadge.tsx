import { Badge } from '@suite-native/atoms';
import { DiscreetTranslation } from '@suite-native/formatters';

type TronUnassignedVotesBadgeProps = {
    count: string;
    shouldShowStakingIcon?: boolean;
};

export const TronUnassignedVotesBadge = ({
    count,
    shouldShowStakingIcon,
}: TronUnassignedVotesBadgeProps) => (
    <Badge
        intent="info"
        icon={shouldShowStakingIcon ? 'piggyBank' : 'info'}
        size="small"
        label={
            <DiscreetTranslation
                id="earn.tron.votesLeftBadge"
                values={{ count }}
                variant="body-xs"
                color="contentInfo"
            />
        }
    />
);
