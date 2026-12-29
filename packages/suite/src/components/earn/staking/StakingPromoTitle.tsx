import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { isApyAvailable } from '@suite-common/wallet-utils';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';

type StakingPromoTitleProps = {
    displaySymbol: ReactNode;
    rate: number | null;
    rateKind: StakingRateKind | null;
};

export const StakingPromoTitle = ({ displaySymbol, rate, rateKind }: StakingPromoTitleProps) => {
    const formatApyValue = useFormatApy();

    if (rateKind === null || !isApyAvailable(rate)) {
        return (
            <Translation
                id="TR_EARN_STAKING_BANNER_DETAIL_TITLE_NO_RATE"
                values={{ displaySymbol }}
            />
        );
    }

    return (
        <Translation
            id={
                rateKind === 'apr'
                    ? 'TR_EARN_STAKING_BANNER_DETAIL_TITLE_APR'
                    : 'TR_EARN_STAKING_BANNER_DETAIL_TITLE'
            }
            values={{ [rateKind]: formatApyValue(rate), displaySymbol }}
        />
    );
};
