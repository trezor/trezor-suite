import { Translation } from '@suite/intl';
import { type StakingRateKind } from '@suite-common/earn-staking-common';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';

type EarnRateLabelProps = {
    rate: number | null;
    rateKind?: StakingRateKind;
};

export const EarnRateLabel = ({ rate, rateKind = 'apy' }: EarnRateLabelProps) => {
    const formatApyValue = useFormatApy();

    return (
        <Translation
            id={rateKind === 'apy' ? 'TR_EARN_YIELD_BADGE_RATE' : 'TR_EARN_YIELD_BADGE_RATE_APR'}
            values={{ [rateKind]: formatApyValue(rate) }}
        />
    );
};
