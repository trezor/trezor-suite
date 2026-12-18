import { ContextMessage } from '@suite/message-system';
import { Context } from '@suite-common/message-system';

import { useStakingPositionDetail } from './useStakingPositionDetail';

// The legal notice of the gateway accompanies the offer of a first stake, as it did below the
// legacy empty staking card.
export const StakingPositionDetailLegalMessage = () => {
    const { position } = useStakingPositionDetail();

    if (position !== null) {
        return null;
    }

    return <ContextMessage context={Context.getLegal('gateway')} />;
};
