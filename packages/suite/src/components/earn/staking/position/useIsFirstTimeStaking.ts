import {
    hasPendingStakingOperation,
    isStakingPositionActive,
} from '@suite-common/earn-staking-common';

import { useStakedElsewhere } from './useStakedElsewhere';
import { useStakingPositionDetail } from './useStakingPositionDetail';

export const useIsFirstTimeStaking = (): boolean => {
    const { position } = useStakingPositionDetail();
    const { hasStakeElsewhere } = useStakedElsewhere();

    const hasStaked =
        position !== null &&
        (isStakingPositionActive(position) || hasPendingStakingOperation(position));

    return !hasStaked && !hasStakeElsewhere;
};
