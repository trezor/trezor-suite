import { useSelector } from 'react-redux';

import { selectIsDiscreteModeActive } from '@suite-common/discreet-mode';
import { Badge, DiscreetPlaceholder } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type TronUnassignedVotesBadgeProps = {
    count: string;
    shouldShowStakingIcon?: boolean;
};

export const TronUnassignedVotesBadge = ({
    count,
    shouldShowStakingIcon,
}: TronUnassignedVotesBadgeProps) => {
    const isDiscreetMode = useSelector(selectIsDiscreteModeActive);

    return (
        <Badge
            intent="info"
            icon={shouldShowStakingIcon ? 'piggyBank' : 'info'}
            size="small"
            label={
                isDiscreetMode ? (
                    <Translation
                        id="earn.tron.votesLeftBadgeDiscreet"
                        values={{
                            count: <DiscreetPlaceholder color="contentInfo" variant="body-xs" />,
                        }}
                    />
                ) : (
                    <Translation id="earn.tron.votesLeftBadge" values={{ count }} />
                )
            }
        />
    );
};
