import { Badge } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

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
        label={<Translation id="earn.tron.votesLeftBadge" values={{ count }} />}
    />
);
