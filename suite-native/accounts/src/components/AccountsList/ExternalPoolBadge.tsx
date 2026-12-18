import { Badge } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type ExternalPoolBadgeProps = {
    shouldShowStakingIcon?: boolean;
};

export const ExternalPoolBadge = ({ shouldShowStakingIcon }: ExternalPoolBadgeProps) => (
    <Badge
        intent="info"
        icon={shouldShowStakingIcon ? 'piggyBank' : 'info'}
        size="small"
        label={<Translation id="accountList.externalPool" />}
    />
);
